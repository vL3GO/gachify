import { useEffect, useRef } from 'react';

// The original storefront advances one tab every 4.5 seconds on desktop.
export function useGameTabsAutoscroll<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const list = ref.current;
    if (!list) return;
    let pausedUntil = 0;
    const pause = () => { pausedUntil = Date.now() + 8000; };
    list.addEventListener('pointerdown', pause, true);
    list.addEventListener('wheel', pause, { passive: true, capture: true });
    const timer = window.setInterval(() => {
      if (document.hidden || !window.matchMedia('(min-width:901px)').matches || window.matchMedia('(prefers-reduced-motion:reduce)').matches) return;
      if (list.matches(':hover,:focus-within') || Date.now() < pausedUntil) return;
      const box = list.getBoundingClientRect();
      if (box.bottom <= 0 || box.top >= window.innerHeight) return;
      const max = list.scrollWidth - list.clientWidth;
      if (max < 2) return;
      const styles = getComputedStyle(list);
      const gap = parseFloat(styles.columnGap) || 16;
      const step = (list.firstElementChild?.getBoundingClientRect().width || list.clientWidth / 4) + gap;
      if (Math.abs(list.scrollLeft) >= max - 3) list.scrollTo({ left: 0, behavior: 'smooth' });
      else list.scrollBy({ left: styles.direction === 'rtl' ? -step : step, behavior: 'smooth' });
    }, 4500);
    return () => {
      window.clearInterval(timer);
      list.removeEventListener('pointerdown', pause, true);
      list.removeEventListener('wheel', pause, true);
    };
  }, []);
  return ref;
}
