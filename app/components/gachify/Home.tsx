import { useEffect, useRef, useState } from 'react';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { useDocumentClass } from '@salla.sa/twilight-theme-engine/hooks/useDocumentClass';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { product } from '@salla.sa/twilight-theme-engine/api/product';
import type { Product } from '@salla.sa/twilight-theme-engine/types';
import { ASSETS, GAMES, categoryId, type Game } from '../../lib/gachify';
import { Hero } from './Hero';
import { useGameTabsAutoscroll } from '../../hooks/useGameTabsAutoscroll';
import { QuickTopup } from './QuickTopup';
import { PackageCard } from './PackageCard';
import { RecentOrder } from './RecentOrder';
import tamaraLogo from '../../assets/tamara.svg';

function Packages({installments=false}: {installments?:boolean}) {
  const {theme}=useTwilight();const [game,setGame]=useState<Game>(GAMES[0]),[items,setItems]=useState<Product[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(false);
  const category=categoryId(game,theme?.settings,installments);
  const carousel=useRef<HTMLDivElement>(null);
  const {ref:tabs,dragging}=useGameTabsAutoscroll<HTMLDivElement>();
  useEffect(()=>{carousel.current?.scrollTo({left:0});},[category]);
  useEffect(()=>{const controller=new AbortController();setLoading(true);setError(false);setItems([]);void product.list({source:'categories',sourceValue:[category],perPage:24,signal:controller.signal}).then(result=>{if(!controller.signal.aborted)setItems(result.items);}).catch(()=>{if(!controller.signal.aborted)setError(true);}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});return()=>controller.abort();},[category]);
  return <section className={`s-block aali-products-tabs ${installments?'gachify-installments':''}`}><div ref={tabs} className={`tabs gachify-game-tab-list ${dragging?'gr-tabs-dragging':''}`} id={installments?undefined:'gr-games'}>{GAMES.map(item=><button type="button" key={item.key} className={`tab-trigger gachify-game-tab gr-world-tab ${game.key===item.key?'is-active gachify-tab-active':''}`} data-gr-tab={item.key} aria-pressed={game.key===item.key} onClick={()=>setGame(item)}><img className="gr-world-art" src={`${ASSETS}/${item.key==='marvel'?'topup/marvel/tab-banner.webp':`revamp/${item.key}-category.webp`}`} alt="" loading="lazy"/><span className="gr-world-copy"><strong>{item.ar}</strong><bdi>{item.name}</bdi></span>{installments&&<span className="gf-tamara-tab"><img src={tamaraLogo} alt="تمارا"/></span>}<span className="gr-world-arrow">‹</span></button>)}</div><div className="gf-package-grid gf-package-carousel" ref={carousel} aria-busy={loading}>{loading?<p>جاري تحميل الباقات…</p>:error?<p role="status">تعذر تحميل الباقات.</p>:items.length?items.map(item=><PackageCard key={item.id} product={item} game={game.key}/>):<p>لا توجد باقات متاحة حاليًا.</p>}</div><div className="gf-carousel-controls"><button type="button" aria-label="الباقات السابقة" onClick={()=>carousel.current?.scrollBy({left:carousel.current.clientWidth*.85,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})}>→</button><button type="button" aria-label="الباقات التالية" onClick={()=>carousel.current?.scrollBy({left:-carousel.current.clientWidth*.85,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})}>←</button></div><Link className="gr-view-all" href={`/-/c${category}`}>عرض الكل ←</Link></section>;
}

export function GachifyHome() {
  const {theme}=useTwilight();useDocumentClass({body:{class:'index gachify-revamp'}});
  const announcement=String((theme?.settings as {gachify_announcement?:string})?.gachify_announcement||'كاش باك 1% على جميع الطلبات وخصم على السلة بمناسبة الإفتتاح!');
  return <><div className="gachify-announcement" role="region" aria-label="إعلانات المتجر"><span className="sr-only">{announcement}</span><div className="gf-announcement-track" aria-hidden="true">{Array.from({length:12},(_,index)=><span key={index}><i className="sicon-shopping-cart"/>{announcement}</span>)}</div></div><div className="gr-home-top"><Hero/><div className="gr-quick"><QuickTopup/></div></div><div className="gr-installments-heading" aria-hidden="true">✦</div><RecentOrder/><Packages/><div className="gr-installments-heading" aria-hidden="true">✦</div><section className="gf-installment-banner" aria-label="تقسيط مع تمارا"><img src="https://cdn.files.salla.network/other/829718970/e782f2ad-453b-4f23-820d-5d32c08c17c8-original.webp" alt="اشحن ألعابك وقسّط مع تمارا" loading="lazy"/></section><div className="gr-installments-heading" aria-hidden="true">✦</div><Packages installments/><section id="gr-help" className="gr-help"><span className="gr-eyebrow">نرتبها لك</span><h2>معلومات وطريقة الشحن</h2>{[
    ['كيف أختار الباقة؟','اختر لعبتك ثم الباقة المناسبة. راجع تفاصيل المنتج لمعرفة الكمية وطريقة الشحن.'],
    ['كيف أتأكد من حسابي؟','طابق رقم اللاعب UID والسيرفر مع بيانات حسابك داخل اللعبة قبل الدفع.'],
    ['هل كل الباقات تدعم UID؟','طريقة الشحن تختلف بحسب المنتج. استخدم الحقول والتعليمات الموجودة في صفحة الباقة التي اخترتها.'],
    ['هل بونص أول شحن مضمون؟','بونص اللعبة يعتمد على أهلية حسابك وشروط اللعبة. راجع وصف الباقة قبل الطلب.'],
  ].map(([question,answer])=><details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</section></>;
}
