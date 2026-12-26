"use client";

import { useEffect, useRef } from "react";

/** Sits inside a sideways-scrolling tab bar and brings the selected tab into view when it changes. */
export function ScrollToCurrent({ current }: { current: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const bar = ref.current?.parentElement;
    const tab = bar?.querySelector<HTMLElement>('[aria-current="page"]');
    if (bar && tab) {
      const b = bar.getBoundingClientRect(), t = tab.getBoundingClientRect();
      bar.scrollLeft += t.left - b.left - (b.width - t.width) / 2;
    }
  }, [current]);
  return <span ref={ref} hidden />;
}
