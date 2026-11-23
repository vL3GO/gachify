import { useEffect, useRef, useState } from 'react';

export type TabMotion = {autoplay?:boolean; interval?:number; draggable?:boolean};

// The original storefront advances one tab every 4.5 seconds on desktop.
export function useGameTabsAutoscroll<T extends HTMLElement>({autoplay=true,interval=4500,draggable=true}:TabMotion={}) {
  const ref = useRef<T>(null);
  const [dragging,setDragging]=useState(false);
  useEffect(() => {
    const list = ref.current;
    if (!list) return;
    let pausedUntil = 0;
    let drag: {id:number;x:number;start:number;moved:boolean}|null=null;
    let suppress=false;
    let releaseTimer:ReturnType<typeof setTimeout>|undefined;
    const down=(event:PointerEvent)=>{
      if(draggable&&window.matchMedia('(min-width:901px)').matches&&event.pointerType==='mouse'&&event.button===0) drag={id:event.pointerId,x:event.clientX,start:list.scrollLeft,moved:false};
    };
    const move=(event:PointerEvent)=>{
      if(!drag||event.pointerId!==drag.id)return;
      const delta=event.clientX-drag.x;
      if(!drag.moved&&Math.abs(delta)<7)return;
      if(!drag.moved){drag.moved=true;list.setPointerCapture(event.pointerId);setDragging(true);}
      event.preventDefault();list.scrollLeft=drag.start-delta;
    };
    const up=()=>{
      if(!drag)return;
      const state=drag;drag=null;suppress=state.moved;setDragging(false);
      if(state.moved){
        const sign=getComputedStyle(list).direction==='rtl'?-1:1,max=Math.max(0,list.scrollWidth-list.clientWidth),gap=parseFloat(getComputedStyle(list).columnGap)||16;
        const step=(list.firstElementChild?.getBoundingClientRect().width||list.clientWidth/4)+gap;
        const before=state.start*sign,position=list.scrollLeft*sign,delta=position-before;
        let target=Math.round(position/step)*step;
        if(Math.abs(delta)>7&&Math.round(position/step)===Math.round(before/step))target=(Math.round(before/step)+(delta>0?1:-1))*step;
        list.scrollTo({left:Math.min(max,Math.max(0,target))*sign,behavior:window.matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
        releaseTimer=setTimeout(()=>{suppress=false;},0);
      }
    };
    const cancel=()=>{drag=null;suppress=false;setDragging(false);};
    const click=(event:MouseEvent)=>{if(suppress){event.preventDefault();event.stopImmediatePropagation();suppress=false;}};
    const nativeDrag=(event:DragEvent)=>{if(window.matchMedia('(min-width:901px)').matches)event.preventDefault();};
    list.addEventListener('pointerdown',down);list.addEventListener('pointermove',move);list.addEventListener('pointerup',up);list.addEventListener('pointercancel',cancel);list.addEventListener('click',click,true);list.addEventListener('dragstart',nativeDrag);
    const pause = () => { pausedUntil = Date.now() + 8000; };
    list.addEventListener('pointerdown', pause, true);
    list.addEventListener('wheel', pause, { passive: true, capture: true });
    const timer = window.setInterval(() => {
      if (!autoplay || document.hidden || !window.matchMedia('(min-width:901px)').matches || window.matchMedia('(prefers-reduced-motion:reduce)').matches) return;
      if (drag || list.matches(':hover,:focus-within') || Date.now() < pausedUntil) return;
      const box = list.getBoundingClientRect();
      if (box.bottom <= 0 || box.top >= window.innerHeight) return;
      const max = list.scrollWidth - list.clientWidth;
      if (max < 2) return;
      const styles = getComputedStyle(list);
      const gap = parseFloat(styles.columnGap) || 16;
      const step = (list.firstElementChild?.getBoundingClientRect().width || list.clientWidth / 4) + gap;
      if (Math.abs(list.scrollLeft) >= max - 3) list.scrollTo({ left: 0, behavior: 'smooth' });
      else list.scrollBy({ left: styles.direction === 'rtl' ? -step : step, behavior: 'smooth' });
    }, Number.isFinite(interval)?Math.max(1000,interval):4500);
    return () => {
      window.clearInterval(timer);clearTimeout(releaseTimer);
      list.removeEventListener('pointerdown',down);list.removeEventListener('pointermove',move);list.removeEventListener('pointerup',up);list.removeEventListener('pointercancel',cancel);list.removeEventListener('click',click,true);list.removeEventListener('dragstart',nativeDrag);
      list.removeEventListener('pointerdown', pause, true);
      list.removeEventListener('wheel', pause, true);
    };
  }, [autoplay,interval,draggable]);
  return {ref,dragging};
}
