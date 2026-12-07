"use client";

import { useEffect } from "react";

/**
 * Smooth desktop wheel input without translating the document. The assembly
 * sequence uses window.scrollY and sticky/fixed elements; preserving native
 * document geometry also keeps modals, focus, anchors and scroll restoration intact.
 */
export default function SmoothPageScroll() {
  useEffect(() => {
    const media = window.matchMedia(
      "(min-width: 768px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)"
    );
    let disposed = false;
    let generation = 0;
    let cleanup: (() => void) | undefined;

    async function configure() {
      const current = ++generation;
      cleanup?.();
      cleanup = undefined;
      if (!media.matches) return;
      try {
        const [{ gsap }, { ScrollToPlugin }] = await Promise.all([
          import("gsap"),
          import("gsap/dist/ScrollToPlugin")
        ]);
        if (disposed || generation !== current || !media.matches) return;
        gsap.registerPlugin(ScrollToPlugin);
        const root = document.documentElement;
        let tween: ReturnType<typeof gsap.to> | undefined;
        let destination = window.scrollY;

        function stop() {
          const previous = tween;
          tween = undefined;
          previous?.kill();
          root.classList.remove("gola-wheel-smoothing");
          destination = window.scrollY;
        }
        function blocked() {
          return ["hidden", "clip"].includes(getComputedStyle(document.body).overflowY)
            || ["hidden", "clip"].includes(getComputedStyle(root).overflowY)
            || Boolean(document.querySelector('[aria-modal="true"]'));
        }
        function nestedTarget(event: WheelEvent) {
          for (const item of event.composedPath()) {
            if (!(item instanceof HTMLElement) || item === document.body || item === root) continue;
            if (item.matches('input,textarea,select,[contenteditable="true"],[role="dialog"],[data-native-scroll]')) return true;
            const style = getComputedStyle(item);
            if (/(auto|scroll|overlay)/.test(style.overflowY) && item.scrollHeight > item.clientHeight + 1) return true;
            if (/(auto|scroll|overlay)/.test(style.overflowX) && item.scrollWidth > item.clientWidth + 1) return true;
          }
          return false;
        }
        function wheel(event: WheelEvent) {
          if (event.defaultPrevented || !event.cancelable || event.ctrlKey || event.metaKey ||
              event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY) ||
              blocked() || nestedTarget(event)) {
            if (tween) stop();
            return;
          }
          const scroller = document.scrollingElement || root;
          const max = Math.max(0, scroller.scrollHeight - window.innerHeight);
          if (!max) return;
          const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
          const next = Math.max(0, Math.min(max, (tween ? destination : window.scrollY) + event.deltaY * unit));
          if (!tween && Math.abs(next - window.scrollY) < 1) return;
          event.preventDefault();
          stop();
          destination = next;
          root.classList.add("gola-wheel-smoothing");
          tween = gsap.to(window, {
            duration: 0.48,
            ease: "power2.out",
            scrollTo: { y: next, autoKill: true, onAutoKill: stop },
            overwrite: "auto",
            onComplete: () => { tween = undefined; root.classList.remove("gola-wheel-smoothing"); },
            onInterrupt: () => { root.classList.remove("gola-wheel-smoothing"); }
          });
        }
        function keydown(event: KeyboardEvent) {
          if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " ", "Tab", "Escape"].includes(event.key)) stop();
        }
        const observer = new MutationObserver(() => { if (tween && blocked()) stop(); });
        observer.observe(document.body, { attributes: true, attributeFilter: ["style", "class"] });
        window.addEventListener("wheel", wheel, { passive: false });
        window.addEventListener("keydown", keydown);
        window.addEventListener("pointerdown", stop, { passive: true });
        window.addEventListener("touchstart", stop, { passive: true });
        window.addEventListener("resize", stop);
        window.addEventListener("hashchange", stop);
        cleanup = () => {
          stop();
          observer.disconnect();
          window.removeEventListener("wheel", wheel);
          window.removeEventListener("keydown", keydown);
          window.removeEventListener("pointerdown", stop);
          window.removeEventListener("touchstart", stop);
          window.removeEventListener("resize", stop);
          window.removeEventListener("hashchange", stop);
        };
      } catch {
        // Optional motion enhancement must never prevent native scrolling.
      }
    }
    void configure();
    media.addEventListener("change", configure);
    return () => {
      disposed = true;
      generation++;
      media.removeEventListener("change", configure);
      cleanup?.();
    };
  }, []);
  return null;
}
