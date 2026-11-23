import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useDocumentClass } from '@salla.sa/twilight-theme-engine/hooks/useDocumentClass';
import { useMotionAllowed } from '../../hooks/useMotionAllowed';

const RevealContext = createContext(false);

export function ContentReveal({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  return <RevealContext.Provider value={enabled}>{children}</RevealContext.Provider>;
}

export function useContentReveal<T extends HTMLElement>(index = 0) {
  const enabled = useContext(RevealContext), motion = useMotionAllowed();
  const ref = useRef<T>(null);
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    if (!enabled || !motion || !ref.current || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { setRevealed(true); observer.disconnect(); }
    }, { threshold: .08, rootMargin: '0px 0px -32px 0px' });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [enabled, motion]);
  return {
    ref,
    className: enabled && motion ? `gachify-reveal${revealed ? ' is-revealed' : ''}` : '',
    style: { '--gachify-reveal-delay': `${55 * (Math.max(0, index) % 5)}ms` } as CSSProperties,
  };
}

export function ScrollProgress() {
  const [progress, setProgress] = useState({ width: 0, visible: false });
  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const available = document.documentElement.scrollHeight - window.innerHeight;
        setProgress({ width: available > 0 ? Math.min(100, Math.max(0, window.scrollY / available * 100)) : 0, visible: available > 80 });
      });
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    observer?.observe(document.documentElement);
    return () => { cancelAnimationFrame(frame); observer?.disconnect(); window.removeEventListener('scroll', update); window.removeEventListener('resize', update); };
  }, []);
  return <div id="gachify-scroll-progress" aria-hidden="true" style={{ visibility: progress.visible ? 'visible' : 'hidden' }}><span style={{ width: `${progress.width}%` }} /></div>;
}

export function StoreCursor() {
  const [enabled, setEnabled] = useState(false);
  const [cursor, setCursor] = useState({ x: -100, y: -100, visible: false, interactive: false, text: false, pressed: false });
  useDocumentClass({ body: { class: enabled ? ['gachify-custom-cursor'] : [] } });
  useEffect(() => {
    const media = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    const sync = () => { setEnabled(media.matches); setCursor(value => ({ ...value, visible: false })); };
    sync(); media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);
  useEffect(() => {
    if (!enabled) return;
    let frame = 0, x = -100, y = -100, targetX = x, targetY = y;
    const paint = () => {
      x += .34 * (targetX - x); y += .34 * (targetY - y);
      setCursor(value => ({ ...value, x, y }));
      frame = Math.abs(targetX - x) > .25 || Math.abs(targetY - y) > .25 ? requestAnimationFrame(paint) : 0;
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      targetX = event.clientX; targetY = event.clientY;
      const target = event.target instanceof Element ? event.target : null;
      setCursor(value => ({ ...value, visible: true,
        interactive: !!target?.closest('a,button,salla-button,salla-add-product-button,input[type="submit"],input[type="button"],.btn,[role="button"],[data-gachify-cursor="interactive"]'),
        text: !!target?.closest('input:not([type="button"]):not([type="submit"]):not([type="checkbox"]):not([type="radio"]),textarea,[contenteditable="true"]'),
      }));
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const down = () => setCursor(value => ({ ...value, pressed: true }));
    const up = () => setCursor(value => ({ ...value, pressed: false }));
    const hide = () => setCursor(value => ({ ...value, visible: false, pressed: false }));
    const leave = (event: PointerEvent) => { if (!event.relatedTarget) hide(); };
    window.addEventListener('pointermove', move, { passive: true }); window.addEventListener('pointerdown', down); window.addEventListener('pointerup', up); window.addEventListener('blur', hide); document.addEventListener('pointerout', leave);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('pointermove', move); window.removeEventListener('pointerdown', down); window.removeEventListener('pointerup', up); window.removeEventListener('blur', hide); document.removeEventListener('pointerout', leave); };
  }, [enabled]);
  if (!enabled) return null;
  return <div id="gachify-cursor" aria-hidden="true" className={[cursor.visible && 'is-visible', cursor.interactive && 'is-interactive', cursor.text && 'is-text', cursor.pressed && 'is-pressed'].filter(Boolean).join(' ')} style={{ transform: `translate3d(${cursor.x}px,${cursor.y}px,0) translate(-50%,-50%)` }} />;
}
