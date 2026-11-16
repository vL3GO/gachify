import { useEffect, useRef, useState } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { product, parseNextPageToken } from '@salla.sa/twilight-theme-engine/api/product';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import type { Product } from '@salla.sa/twilight-theme-engine/types';
import { GAMES,categoryId,productImage } from '../../lib/gachify';
import {normalizeSearch,parseSearch} from '../../lib/gachifySearch';

const cache=new Map<string,{time:number;promise:Promise<Product[]>}>();
async function catalog(store:string,id:number) {
  const key=`${store}:${id}`;const saved=cache.get(key);if(saved&&Date.now()-saved.time<60000)return saved.promise;
  const promise=(async()=>{const items:Product[]=[];let next:string|null=null;for(let page=1;page<=10;page++){const response=await product.list({source:'categories',sourceValue:[id],perPage:100,...(next?parseNextPageToken(next):{}),signal:AbortSignal.timeout(15000)});items.push(...response.items);next=response.next;if(!next)break;}return Array.from(new Map(items.map(item=>[String(item.id),item])).values());})();
  cache.set(key,{time:Date.now(),promise});promise.catch(()=>{if(cache.get(key)?.promise===promise)cache.delete(key);});return promise;
}

export function SmartSearch({onClose}: {onClose:()=>void}) {
  const {store,theme}=useTwilight();
  const [mode,setMode]=useState<'all'|'regular'|'tamara'>('all');
  const [query,setQuery]=useState(''),[items,setItems]=useState<Product[]>([]),[loading,setLoading]=useState(false),[error,setError]=useState('');
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{dialog.current?.showModal();return()=>dialog.current?.close();},[]);
  useEffect(()=>{
    const controller=new AbortController();setError('');
    if(!query.trim()){setItems([]);setLoading(false);return()=>controller.abort();}
    setLoading(true);
    const timer=setTimeout(()=>{void (async()=>{
      const parsed=parseSearch(query);const games=parsed.game?[parsed.game]:GAMES;
      const payments=parsed.installments||mode==='tamara'?[true]:mode==='regular'?[false]:[false,true];
      const results=await Promise.allSettled(games.flatMap(game=>payments.map(installments=>catalog(String(store.id),categoryId(game,theme?.settings,installments)))));
      if(controller.signal.aborted)return;
      const products=results.flatMap(result=>result.status==='fulfilled'?result.value:[]);
      const matches=Array.from(new Map(products.filter(item=>parsed.terms.every(term=>normalizeSearch(item.name).includes(term))).map(item=>[String(item.id),item])).values());
      setItems(matches.slice(0,30));if(results.some(result=>result.status==='rejected'))setError(matches.length?'تعذر تحميل بعض الألعاب.':'تعذر تحميل الباقات. حاول مجددًا.');
    })().catch(()=>{if(!controller.signal.aborted)setError('تعذر البحث. حاول مرة أخرى.');}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});},250);
    return()=>{clearTimeout(timer);controller.abort();};
  },[query,mode,store.id,theme?.settings]);
  return <dialog ref={dialog} className="gr-smart-search" onClose={onClose} onClick={event=>{if(event.target===event.currentTarget)onClose();}}><div className="gr-search-header"><h2>ابحث عن لعبة أو باقة</h2><button type="button" onClick={onClose} aria-label="إغلاق البحث">×</button></div><div className="gr-search-modes">{([["all","الكل"],["regular","عادي"],["tamara","تمارا"]] as const).map(([value,label])=><button type="button" key={value} aria-pressed={mode===value} onClick={()=>setMode(value)}>{label}</button>)}</div><input autoFocus type="search" value={query} placeholder="اسم اللعبة أو كمية الباقة…" aria-label="البحث في الباقات" onChange={event=>setQuery(event.target.value)}/><p role="status">{loading?'جاري البحث في الباقات…':error||(!items.length&&query?'لا توجد نتائج مطابقة.':'')}</p><div className="gr-search-results">{items.map(item=><Link href={`/-/p${item.id}`} key={item.id} className="gr-search-result" onClick={onClose}><img src={productImage(item)} alt=""/><div className="gr-search-result-copy"><strong>{item.name.split('|')[0]}</strong><span>{Number(item.is_on_sale?item.sale_price??item.price:item.price).toLocaleString('ar-SA')} ر.س</span></div></Link>)}</div></dialog>;
}
