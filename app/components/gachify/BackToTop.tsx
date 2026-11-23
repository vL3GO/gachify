import { useEffect, useState } from 'react';

export function BackToTop() {
  const [visible,setVisible]=useState(false);
  useEffect(()=>{let frame=0;const update=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>setVisible(window.scrollY>520));};update();window.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',update);return()=>{cancelAnimationFrame(frame);window.removeEventListener('scroll',update);window.removeEventListener('resize',update);};},[]);
  return <button id="gachify-back-to-top" type="button" className={visible?'is-visible':''} aria-hidden={!visible} tabIndex={visible?0:-1} aria-label="العودة إلى الأعلى" onClick={()=>window.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}>↑</button>;
}
