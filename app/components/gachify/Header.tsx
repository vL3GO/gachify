import { CharacterAvatar } from './CharacterAvatar';
import { HookSlot } from '@salla.sa/twilight-theme-engine/hooks/HookSlot';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { SallaUserMenuCore as SallaUserMenu } from '@salla.sa/twilight-components-react/user-menu';
import { useRouterState } from '@tanstack/react-router';
import { ASSETS, GAMES, categoryId } from '../../lib/gachify';
import { gameBindings } from '../../lib/gachifyBlocks';
import { GameLinks } from './GameLinks';

const SmartSearch=lazy(()=>import('./SmartSearch').then(module=>({default:module.SmartSearch})));
function CartLink() {
  const [count,setCount]=useState(0);
  useEffect(()=>{
    let active=true;let cleanup=()=>{};
    void Promise.resolve(window.salla?.onReady?.()).then(()=>{
      if(!active)return;
      const sdk=window.salla;
      const update=(summary?:unknown)=>{if(!active)return;const value=Number((summary as {count?:unknown}|undefined)?.count??sdk?.storage?.get('cart.summary.count',0));setCount(Number.isFinite(value)?Math.max(0,Math.floor(value)):0);};
      update();sdk?.event?.on('cart::updated',update);cleanup=()=>sdk?.event?.off('cart::updated',update);
    });
    return()=>{active=false;cleanup();};
  },[]);
  return <Link href="/cart" className="gf-cart-link" aria-label={`السلة، ${count} منتج`}><i className="sicon-shopping-bag" aria-hidden="true"/><span>{count.toLocaleString('ar-SA')}</span></Link>;
}
export function GachifyHeader() {
  const {theme,store}=useTwilight();const [open,setOpen]=useState(false),[search,setSearch]=useState(false);const dropdown=useRef<HTMLDivElement>(null);
  const bindings=gameBindings(theme?.settings?.gachify_menu_games,theme?.settings);
  const configuredPity=(theme?.settings as {gachify_pity_url?:unknown})?.gachify_pity_url;
  const pityUrl=typeof configuredPity==='string'&&/^\/(?!\/)/.test(configuredPity)?configuredPity:'/pity';
  const pathname=useRouterState({select:state=>state.location.pathname});
  useEffect(()=>{setOpen(false);setSearch(false);},[pathname]);
  useEffect(()=>{const close=(event:PointerEvent)=>{if(!dropdown.current?.contains(event.target as Node))setOpen(false);};document.addEventListener('pointerdown',close);return()=>document.removeEventListener('pointerdown',close);},[]);
  return <><header className="store-header gf-native-header"><HookSlot name="header:start"/><div id="mainnav" className="main-nav-container"><div className="inner"><div className="container header-inner-wrapper">
    <Link href="/" className="header-logo-wrapper"><img src={typeof theme?.settings?.gachify_logo==='string'?theme.settings.gachify_logo:`${ASSETS}/revamp/logo.webp`} alt={store.name||'Gachify'} width="160" height="70" fetchPriority="high"/></Link><div className="header-actions"><SallaUserMenu avatarOnly={false} showHeader showTrigger>{theme?.settings?.gachify_character_avatar!==false&&<div slot="trigger" className="s-user-menu-trigger"><CharacterAvatar/><span>{'{first_name} {last_name}'}</span><i className="sicon-keyboard_arrow_down" aria-hidden="true"/></div>}</SallaUserMenu><CartLink/></div>
    <nav className="gr-nav" aria-label="تنقل المتجر"><Link href="/">الرئيسية</Link><div className={`gr-games-dropdown ${open?'is-open':''}`} ref={dropdown} onKeyDown={event=>{if(event.key==='Escape')setOpen(false);}}><button type="button" className="gr-games-trigger" aria-expanded={open} aria-controls="gr-games-menu" onClick={()=>setOpen(value=>!value)}>الألعاب</button><div id="gr-games-menu" className="gr-games-menu" hidden={!open}><GameLinks menu bindings={bindings}/></div></div><Link href={`/-/c${bindings[0]?.category??categoryId(GAMES[0],theme?.settings)}`}>الباقات</Link><Link href="/#gr-help">المساعدة</Link><Link href={pityUrl}>سجل السحبات</Link></nav><button type="button" className="gr-search" aria-label="فتح البحث" onClick={()=>setSearch(true)}>ابحث عن لعبة أو باقة…</button>
  </div></div></div><HookSlot name="header:end"/></header>{search&&<Suspense fallback={null}><SmartSearch onClose={()=>setSearch(false)}/></Suspense>}</>;
}
