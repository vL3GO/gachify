import tamaraLogo from '../../assets/tamara.svg';
import { useEffect, useRef, useState } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { product, parseNextPageToken } from '@salla.sa/twilight-theme-engine/api/product';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import type { Product } from '@salla.sa/twilight-theme-engine/types';
import { GAMES,categoryId,productImage, type Game } from '../../lib/gachify';
import {normalizeSearch,parseSearch} from '../../lib/gachifySearch';

type SearchHit={product:Product;game:Game;installments:boolean};
const cache=new Map<string,{time:number;promise:Promise<Product[]>}>();
async function catalog(store:string,id:number) {
  const key=`${store}:${id}`;const saved=cache.get(key);if(saved&&Date.now()-saved.time<60000)return saved.promise;
  const promise=(async()=>{const items:Product[]=[];let next:string|null=null;for(let page=1;page<=10;page++){const response=await product.list({source:'categories',sourceValue:[id],perPage:100,...(next?parseNextPageToken(next):{}),signal:AbortSignal.timeout(15000)});items.push(...response.items);next=response.next;if(!next)break;}return Array.from(new Map(items.map(item=>[String(item.id),item])).values());})();
  cache.set(key,{time:Date.now(),promise});promise.catch(()=>{if(cache.get(key)?.promise===promise)cache.delete(key);});return promise;
}

export function SmartSearch({onClose}: {onClose:()=>void}) {
  const {store,theme}=useTwilight();
  const [retry,setRetry]=useState(0);
  const [query,setQuery]=useState(''),[items,setItems]=useState<SearchHit[]>([]),[loading,setLoading]=useState(false),[error,setError]=useState('');
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{dialog.current?.showModal();return()=>dialog.current?.close();},[]);
  useEffect(()=>{
    const controller=new AbortController();setError('');
    if(!query.trim()){setItems([]);setLoading(false);return()=>controller.abort();}
    setLoading(true);
    const timer=setTimeout(()=>{void (async()=>{
      const parsed=parseSearch(query);const games=parsed.game?[parsed.game]:GAMES;
      const payments=parsed.installments?[true]:[false,true];
      const results=await Promise.allSettled(games.flatMap(game=>payments.map(async installments=>(await catalog(String(store.id),categoryId(game,theme?.settings,installments))).map(product=>({product,game,installments})))));
      if(controller.signal.aborted)return;
      const products=results.flatMap(result=>result.status==='fulfilled'?result.value:[]);
      const matches=Array.from(new Map(products.filter(({product,game})=>!('is_hidden' in product&&product.is_hidden===true)&&parsed.terms.every(term=>normalizeSearch(`${product.name} ${game.ar} ${game.name}`).includes(term))).map(item=>[`${item.product.id}:${item.installments}`,item])).values());
      setItems(matches.slice(0,30));if(results.some(result=>result.status==='rejected'))setError(matches.length?'تعذر تحميل بعض الألعاب.':'تعذر تحميل الباقات. حاول مجددًا.');
    })().catch(()=>{if(!controller.signal.aborted)setError('تعذر البحث. حاول مرة أخرى.');}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});},250);
    return()=>{clearTimeout(timer);controller.abort();};
  },[query,retry,store.id,theme?.settings]);
  const parsed=parseSearch(query);
  return <dialog ref={dialog} className="gr-smart-search" aria-labelledby="gr-search-heading" onClose={onClose} onClick={event=>{if(event.target===event.currentTarget)onClose();}}>
    <div className="gr-search-header gr-smart-search-head"><h2 id="gr-search-heading">ابحث عن لعبتك وباقتك</h2><button type="button" onClick={onClose} aria-label="إغلاق البحث">×</button></div>
    <input autoFocus className="gr-smart-search-input" type="search" value={query} placeholder="قنشن 330، HSR، وذرنق…" aria-label="اسم اللعبة أو الباقة" onChange={event=>setQuery(event.target.value)} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();setRetry(value=>value+1);}}}/>
    <p className="gr-smart-search-status" role="status" aria-live="polite">{loading?'جاري البحث في الباقات…':error||(!items.length&&query?'ما لقينا باقة مطابقة. جرّب اسم اللعبة أو عدد العملات.':items.length?`${items.length} نتيجة`:'')}</p>
    <div className="gr-search-results gr-smart-search-list" aria-busy={loading}>
      {parsed.game&&items.length>0&&<Link className="gr-search-category" href={`/-/c${categoryId(parsed.game,theme?.settings,items[0].installments)}`} onClick={onClose}>كل باقات {items[0].installments?'تمارا — ':''}{parsed.game.ar} ←</Link>}
      {items.map(({product:item,game,installments})=><Link href={`/-/p${item.id}`} key={`${item.id}:${installments}`} className="gr-search-result" data-payment={installments?'tamara':'normal'} onClick={onClose}>
        {productImage(item,game.key)&&<img src={productImage(item,game.key)} alt="" loading="lazy"/>}
        <div className="gr-search-result-copy"><strong>{item.name.split('|')[0]}</strong><small>{game.name}</small></div>
        {installments&&<span className="gr-search-tamara-ribbon" aria-label="تقسيط مع تمارا"><img src={tamaraLogo} alt="تمارا"/></span>}
        <div className="gr-search-result-prices">{Number(item.regular_price)>Number(item.price)&&<del className="gr-search-before">{Number(item.regular_price).toLocaleString('ar-SA')} <i className="sicon-sar" aria-hidden="true"/></del>}<span className="gr-search-price">{Number(item.is_on_sale?item.sale_price??item.price:item.price).toLocaleString('ar-SA')} <i className="sicon-sar" aria-hidden="true"/></span>{item.is_available===false&&<small>غير متاح حاليًا</small>}</div>
      </Link>)}
      {error&&<button type="button" className="gr-search-retry" onClick={()=>setRetry(value=>value+1)}>إعادة المحاولة</button>}
    </div>
  </dialog>;
}
