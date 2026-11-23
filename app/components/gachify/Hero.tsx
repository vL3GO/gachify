import { useEffect, useState } from 'react';
import homeArtwork from '../../assets/gachify/hero-main-v6.webp';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { ASSETS, GAMES } from '../../lib/gachify';
import { useBannerSwipe } from '../../hooks/useBannerSwipe';
import { calendar, bannerArtwork, SERVERS, type Banner } from '../../lib/gachifyCalendar';

function BannerArtwork({banner}:{banner:Banner}) {
  const [ready,setReady]=useState(false),[failed,setFailed]=useState(false),[backup,setBackup]=useState(false);
  if(failed)return null;
  return <div className="gf-live-art" data-kind={banner.artKind||'scene'}><img className={`gf-stage-image ${ready?'is-ready':''}`} src={backup?banner.backupImage:banner.image} alt={banner.name} decoding="async" referrerPolicy="no-referrer" onLoad={event=>{if(event.currentTarget.naturalWidth<600||event.currentTarget.naturalHeight<300){setFailed(true);return;}setReady(true);}} onError={()=>{if(banner.backupImage&&!backup)setBackup(true);else setFailed(true);}}/></div>;
}

export function Hero({title='وجهتك لشحن\nألعابك المفضلة',subtitle='اختر لعبتك وباقتك، والباقي علينا.',buttonText='استعرض باقات الألعاب ←',buttonUrl='#gr-games',image=ASSETS+'/revamp/hero-main-v6.webp',autoplay=true,interval=7500,draggable=true}:{title?:string;subtitle?:string;buttonText?:string;buttonUrl?:string;image?:string;autoplay?:boolean;interval?:number;draggable?:boolean}) {
  const [slide,setSlide]=useState(0),[server,setServer]=useState('eu'),[now,setNow]=useState<number|null>(null),[paused,setPaused]=useState(false);
  const mainArtwork=image===ASSETS+'/revamp/hero-main-v6.webp'?homeArtwork:image;
  const swipe=useBannerSwipe(direction=>setSlide(value=>(value+direction+5)%5),draggable);
  const [rows,setRows]=useState<Banner[]>([]),[rowsGame,setRowsGame]=useState<string|null>(null),[error,setError]=useState('');
  const [updated,setUpdated]=useState(0);
  const game=slide>0?GAMES[slide-1]:null;
  useEffect(()=>{
    const controller=new AbortController();
    for(const item of GAMES.slice(0,4))void calendar(item.key,controller.signal).then(rows=>bannerArtwork(item.key,rows,controller.signal)).catch(()=>{});
    return()=>controller.abort();
  },[]);
  useEffect(()=>{const update=()=>{if(!document.hidden)setNow(Date.now());};update();const tick=setInterval(update,1000);document.addEventListener('visibilitychange',update);return()=>{clearInterval(tick);document.removeEventListener('visibilitychange',update);};},[]);
  useEffect(()=>{
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
    let timer:ReturnType<typeof setInterval>|undefined;
    const update=()=>{clearInterval(timer);if(autoplay&&!paused&&!motion.matches&&!document.hidden)timer=setInterval(()=>setSlide(value=>(value+1)%5),Number.isFinite(interval)?Math.max(1000,interval):7500);};
    update();motion.addEventListener('change',update);document.addEventListener('visibilitychange',update);
    return()=>{clearInterval(timer);motion.removeEventListener('change',update);document.removeEventListener('visibilitychange',update);};
  },[paused,autoplay,interval]);
  useEffect(()=>{
    const controller=new AbortController();setRows([]);setError('');
    if(!game)return()=>controller.abort();
    const load=()=>{const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(12000)]);void calendar(game.key,signal).then(data=>{if(controller.signal.aborted)return;setRows(data);setRowsGame(game.key);setUpdated(Date.now());setError('');void bannerArtwork(game.key,data,signal).then(art=>{if(!controller.signal.aborted)setRows(art);}).catch(()=>{});}).catch(()=>{if(!controller.signal.aborted)setError('تعذر تحديث موعد البانر.');});};
    load();const refresh=setInterval(load,300000);return()=>{controller.abort();clearInterval(refresh);};
  },[game]);
  const fresh=rowsGame===game?.key&&now&&now-updated<1200000;
  const active=fresh?rows.filter(item=>item.times[server]?.start<=now&&item.times[server]?.end>now):[];
  const upcoming=fresh?rows.filter(item=>item.times[server]?.start>now):[];
  const first=upcoming.length?Math.min(...upcoming.map(item=>item.times[server].start)):null;
  const current=active.length?active:upcoming.filter(item=>item.times[server].start===first);
  const artwork=current.filter(item=>item.image);
  const shown=now&&artwork.length?artwork[Math.floor(now/12000)%artwork.length]:null;
  const target=shown?shown.times[server][active.length?'end':'start']:current.length?Math.min(...current.map(item=>item.times[server][active.length?'end':'start'])):null;
  const remaining=now&&target?Math.max(0,Math.floor((target-now)/1000)):null;
  const values=remaining===null?['—','—','—','—']:[Math.floor(remaining/86400),Math.floor(remaining/3600)%24,Math.floor(remaining/60)%60,remaining%60].map(value=>String(value).padStart(2,'0'));
  return <section className="gachify-split-hero" aria-label="ألعاب المتجر وبانر الشحن" onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>setPaused(false)} onFocusCapture={()=>setPaused(true)} onBlurCapture={event=>{if(!event.currentTarget.contains(event.relatedTarget))setPaused(false);}}>
    <div className="gachify-split-banner"><div {...swipe.handlers} className={`banner gachify-countdown-host ${swipe.dragging?'is-dragging':''} ${game?'':'gr-native-main'}`}>
      <div data-real-game={game?.key} data-gr-wide={game?'1':undefined} className={`gachify-banner-slide is-active is-current ${game?'gr-wide-art':'gr-main-slide gr-main-art-ready'}`}>
        {shown&&<BannerArtwork key={`${shown.id}:${shown.image}`} banner={shown}/>}{!game&&<img className="gf-home-official-art" src={mainArtwork} alt="وجهتك لشحن ألعابك المفضلة" fetchPriority="high"/>}
        {!game?<><div className="gr-hero-intro"><h2>{title.split('\n').map((line,index)=><span key={index} style={{display:'block'}}>{line}</span>)}</h2><p>{subtitle}</p><Link className="gr-hero-cta" href={buttonUrl}>{buttonText}</Link></div><img className="gr-hero-logo gr-main-store-logo" src={`${ASSETS}/revamp/logo.webp`} alt="Gachify"/></>:<><div className="gachify-game-indicator" data-game={game.key}><img className="gachify-game-wordmark gr-hero-logo" src={game.key==='hsr'?ASSETS+'/topup/modern/banners/hsr-logo.webp?v=20261011':ASSETS+'/topup/modern/banners/'+game.key+'-home-logo.webp?v=20261011b'} alt={game.name}/></div><img className="gr-hero-logo gr-slide-logo" src={`${ASSETS}/revamp/logo.webp`} alt="Gachify" /><div className="gachify-countdown is-active" dir="rtl"><h2 className="gf-live-heading">{current.length?(active.length?'البانر الحالي':'البانر القادم'):'بانرات اللعبة'}</h2><p className="gachify-countdown-featured">{shown?.name||Array.from(new Set(current.map(item=>item.name))).join(' · ')}</p><p className="gachify-countdown-label">{active.length?'المتبقي على نهاية البانر':'المتبقي على بداية البانر'}</p><div className="gachify-countdown-digits" dir="ltr">{values.map((value,index)=><div className="gachify-countdown-unit" key={index}><b>{value}</b><span>{['يوم','ساعة','دقيقة','ثانية'][index]}</span></div>)}</div><p className="gachify-countdown-status" role="status">{error||(!rows.length?'جاري تحديث موعد البانر…':!current.length?'لا يوجد بانر نشط حاليًا.':'')}</p></div><p className="gachify-banner-server">سيرفر {SERVERS.find(item=>item.id===server)?.name}</p></>}
      </div></div><div className="gachify-banner-footer"><div className="gachify-banner-controls" aria-label="اختيار البانر">{['البانر الرئيسي',...GAMES.slice(0,4).map(item=>`بانر ${item.ar}`)].map((label,index)=><button type="button" key={label} className={`gachify-banner-dot ${slide===index?'is-active':''}`} aria-label={label} aria-pressed={slide===index} onClick={()=>setSlide(index)} />)}</div>{game&&<div className="gachify-server-options" aria-label="سيرفر اللعبة">{SERVERS.filter(item=>game.key==='wuwa'||item.id!=='sea').map(item=><button type="button" key={item.id} aria-pressed={server===item.id} onClick={()=>setServer(item.id)}>{item.name}</button>)}</div>}</div></div>
  </section>;
}
