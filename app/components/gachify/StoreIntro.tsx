import {useLayoutEffect,useState} from 'react';
import type {CSSProperties} from 'react';
import {ASSETS} from '../../lib/gachify';

export const DEFAULT_INTRO_LOGO=`${ASSETS}/revamp/logo.webp`;
const INTRO_DURATION=1500;

export function StoreIntro({logo=DEFAULT_INTRO_LOGO}:{logo?:string}) {
  const [elapsed,setElapsed]=useState(0);
  useLayoutEffect(()=>{
    // Use the document clock so hydration or a remount cannot replay the splash.
    const age=performance.now();
    setElapsed(age);
    const timer=setTimeout(()=>setElapsed(INTRO_DURATION),Math.max(0,INTRO_DURATION-age));
    return()=>clearTimeout(timer);
  },[]);
  if(elapsed>=INTRO_DURATION)return null;
  const style={'--gf-intro-delay':`${-elapsed}ms`} as CSSProperties;
  return <div className="gf-store-intro" style={style} aria-hidden="true"><div className="gf-store-intro-mark"><img className="gf-store-intro-logo" src={logo} alt="" width="260" height="110" decoding="async" fetchPriority="high"/></div></div>;
}
