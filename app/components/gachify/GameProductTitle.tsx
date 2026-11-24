import {useEffect,useRef,useState} from 'react';

export function GameProductTitle({title:rawTitle}:{title:string}) {
  const title=/^[\s\u200e\u200f\u202a-\u202e\u2066-\u2069]*شحن(?:\s|$)/u.test(rawTitle)?rawTitle:'شحن '+rawTitle;
  const box=useRef<HTMLDivElement>(null),measure=useRef<HTMLSpanElement>(null);
  const [size,setSize]=useState<number>();
  useEffect(()=>{
    let active=true;
    const fit=()=>{
      if(!active||!box.current||!measure.current)return;
      const width=box.current.clientWidth,natural=measure.current.getBoundingClientRect().width;
      if(width>0&&natural>0){const maximum=parseFloat(getComputedStyle(measure.current).fontSize);setSize(Math.floor(10*maximum*Math.min(1,width/natural))/10);}
    };
    const observer=new ResizeObserver(fit);observer.observe(box.current!);
    void document.fonts?.ready.then(fit);document.fonts?.addEventListener('loadingdone',fit);fit();
    return()=>{active=false;observer.disconnect();document.fonts?.removeEventListener('loadingdone',fit);};
  },[title]);
  return <div ref={box} className="gr-product-titlebar gf-product-titlebar"><h1 className="gf-product-heading" style={{fontSize:size}}>{title}</h1><span ref={measure} className="gf-product-heading-measure" aria-hidden="true">{title}</span></div>;
}
