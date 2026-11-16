import { useEffect, useState } from 'react';

export function BackToTop() {
  const [visible,setVisible]=useState(false);
  useEffect(()=>{let frame=0;const update=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>setVisible(window.scrollY>600));};update();window.addEventListener('scroll',update,{passive:true});return()=>{cancelAnimationFrame(frame);window.removeEventListener('scroll',update);};},[]);
  return visible?<button id="gachify-back-to-top" type="button" className="gf-back-top" aria-label="العودة إلى الأعلى" onClick={()=>window.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}>↑</button>:null;
}
