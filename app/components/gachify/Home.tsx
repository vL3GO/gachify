import { useEffect, useRef, useState } from 'react';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { gameBindings, type GameBinding } from '../../lib/gachifyBlocks';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { product } from '@salla.sa/twilight-theme-engine/api/product';
import type { Product } from '@salla.sa/twilight-theme-engine/types';
import { ASSETS, GAMES, type Game } from '../../lib/gachify';
import { useGameTabsAutoscroll } from '../../hooks/useGameTabsAutoscroll';
import { PackageCard } from './PackageCard';
import tamaraLogo from '../../assets/tamara.svg';

export function GamePackages({installments=false,bindings,title}: {installments?:boolean;bindings?:GameBinding[];title?:string}) {
  const {theme}=useTwilight();const [game,setGame]=useState<Game>(GAMES[0]),[items,setItems]=useState<Product[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(false);
  const configured=bindings??gameBindings(undefined,theme?.settings);
  const selectedBinding=configured.find(item=>item.game.key===game.key)??configured[0];
  const activeGame=selectedBinding?.game??game;
  const category=(installments?selectedBinding?.installments:selectedBinding?.category)??0;
  const ids=(installments?selectedBinding?.installmentProducts:selectedBinding?.products)??[];
  const signature=ids.join(',');
  const carousel=useRef<HTMLDivElement>(null);
  const {ref:tabs,dragging}=useGameTabsAutoscroll<HTMLDivElement>();
  useEffect(()=>{carousel.current?.scrollTo({left:0});},[category]);
  useEffect(()=>{const controller=new AbortController();if(!category&&!ids.length){setItems([]);setLoading(false);return()=>controller.abort();}setLoading(true);setError(false);setItems([]);void product.list({source:ids.length?'selected':'categories',sourceValue:ids.length?ids:[category],perPage:24,signal:controller.signal}).then(result=>{if(!controller.signal.aborted)setItems(result.items);}).catch(()=>{if(!controller.signal.aborted)setError(true);}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});return()=>controller.abort();},[category,signature]);
  return <section className={`s-block aali-products-tabs ${installments?'gachify-installments':''}`}>{title&&<h2 className="gf-block-title">{title}</h2>}<div ref={tabs} className={`tabs gachify-game-tab-list ${dragging?'gr-tabs-dragging':''}`} id={installments?undefined:'gr-games'}>{configured.map(({game:item})=><button type="button" key={item.key} className={`tab-trigger gachify-game-tab gr-world-tab ${activeGame.key===item.key?'is-active gachify-tab-active':''}`} data-gr-tab={item.key} aria-pressed={activeGame.key===item.key} onClick={()=>setGame(item)}><img className="gr-world-art" src={`${ASSETS}/${item.key==='marvel'?'topup/marvel/tab-banner.webp':`revamp/${item.key}-category.webp`}`} alt="" loading="lazy"/><span className="gr-world-copy"><strong>{item.ar}</strong><bdi>{item.name}</bdi></span>{installments&&<span className="gf-tamara-tab"><img src={tamaraLogo} alt="تمارا"/></span>}<span className="gr-world-arrow">‹</span></button>)}</div><div className="gf-package-grid gf-package-carousel" ref={carousel} aria-busy={loading}>{loading?<p>جاري تحميل الباقات…</p>:error?<p role="status">تعذر تحميل الباقات.</p>:items.length?items.map(item=><PackageCard key={item.id} product={item} game={activeGame.key}/>):<p>لا توجد باقات متاحة حاليًا.</p>}</div><div className="gf-carousel-controls"><button type="button" aria-label="الباقات السابقة" onClick={()=>carousel.current?.scrollBy({left:carousel.current.clientWidth*.85,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})}>→</button><button type="button" aria-label="الباقات التالية" onClick={()=>carousel.current?.scrollBy({left:-carousel.current.clientWidth*.85,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})}>←</button></div><Link className="gr-view-all" href={`/-/c${category}`}>عرض الكل ←</Link></section>;
}
