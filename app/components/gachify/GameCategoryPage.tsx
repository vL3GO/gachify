import {useEffect,useState} from 'react';
import {HookSlot} from '@salla.sa/twilight-theme-engine/hooks';
import {useProduct} from '@salla.sa/twilight-theme-engine/hooks/useProduct';
import {product as productApi} from '@salla.sa/twilight-theme-engine/api/product';
import {ItemsList,type ItemsLoaderFn} from '@salla.sa/twilight-components-react';
import type {Product} from '@salla.sa/twilight-theme-engine/types';
import {Link} from '@salla.sa/twilight-theme-engine/common';
import {type Game} from '../../lib/gachify';
import {CategoryIntro} from './CategoryIntro';
import {PackageCard} from './PackageCard';
import {AddToCartForm} from '../product/AddToCartForm';
import {ProductDescription} from '../product/ProductDetails';
import {BlockHookSlot} from '../common';

function CategoryAccount({product:initialProduct}:{product:Product}) {
  const {product}=useProduct(initialProduct);
  return <AddToCartForm product={product} stickyAddToCart={false} formStartSlot={<header className="gr-account-heading"><h2>بيانات حساب اللعبة</h2></header>}/>;
}

export function GameCategoryPage({game,categoryId,products,next,loader}:{game:Game;categoryId:number;products:Product[];next:string|null;loader:ItemsLoaderFn<Product>}) {
  const [selected,setSelected]=useState(()=>products.find(item=>/(?:^|\s)60(?:\s|$)/.test(item.name))?.id??products[0]?.id);
  const [detail,setDetail]=useState<Product|null>(null),[error,setError]=useState(false),[retry,setRetry]=useState(0);
  useEffect(()=>{
    let active=true;setDetail(null);setError(false);
    if(selected!=null)void productApi.find(String(selected)).then(value=>{if(active){setDetail(value);if(!value)setError(true);}}).catch(()=>{if(active)setError(true);});
    return()=>{active=false;};
  },[selected,retry]);
  const scope={category_id:categoryId};
  return <div className="gf-game-category">
    <CategoryIntro game={game}/>
    <HookSlot name="product:list.start"/>
    <BlockHookSlot name="product.index.before_products_group_with_filter" wrapper="s-before-products-list" scope={scope}/>
    <div className="gc-layout">
      <div className="gc-catalog">
        <HookSlot name="product:list.items.start"/>
        <ItemsList<Product> key={categoryId} items={products} loader={loader} mode={next?'infinite':'static'} className="gc-package-host" itemsClassName="gc-package-list" empty={<p>لا توجد باقات متاحة حاليًا.</p>}>
          {items=>items.map(item=><PackageCard key={item.id} product={item} game={game.key} selected={selected===item.id} onSelect={()=>setSelected(item.id)}/>)}
        </ItemsList>
        <HookSlot name="product:list.items.end"/>
      </div>
      <aside className="gc-sidebar" aria-label="بيانات حساب اللعبة" aria-busy={selected!=null&&!detail&&!error}>
        {detail?<><HookSlot name="product:single.form.start" context={{product:detail}}/><CategoryAccount key={detail.id} product={detail}/><HookSlot name="product:single.form.end" context={{product:detail}}/><Link className="gc-product-link" href={`/-/p${detail.id}`}>عرض تفاصيل المنتج ←</Link></>:error?<div role="status"><p>تعذر تحميل تفاصيل الباقة.</p><button type="button" onClick={()=>setRetry(value=>value+1)}>إعادة المحاولة</button></div>:<p role="status">{selected!=null?'جاري تحميل بيانات الباقة…':'اختر باقتك لعرض بيانات الحساب.'}</p>}
      </aside>
      {detail?.description&&<section className="gc-description" aria-label="وصف الباقة"><ProductDescription product={detail}/></section>}
    </div>
    <BlockHookSlot name="product.index.after_products_group_with_filter" wrapper="s-after-products-list" scope={scope}/>
    <BlockHookSlot name="product.index.after_testimonials" wrapper="s-after-testimonials" scope={scope}/>
    <HookSlot name="product:list.end"/>
  </div>;
}
