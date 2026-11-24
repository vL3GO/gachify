import { useContentReveal } from './StoreEffects';
import type { Product } from '@salla.sa/twilight-theme-engine/types';
import { Link, CurrencySymbol } from '@salla.sa/twilight-theme-engine/common';
import { productImage, type GameKey } from '../../lib/gachify';
import { PRODUCT_IMAGE_PLACEHOLDER } from '../../lib/productImage';

export function PackageCard({ product, game, selected, onSelect, revealIndex=0 }: {product: Product; game?: GameKey; selected?: boolean; onSelect?: () => void;revealIndex?:number}) {
  const reveal=useContentReveal<HTMLElement>(revealIndex);
  const price = Number(product.is_on_sale ? product.sale_price ?? product.price : product.price);
  const regular = Number(product.regular_price);
  const title=product.name.split('|')[0].trim();
  const amount=title.replace(/[٠-٩]/g,digit=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit))).match(/(?:^|\s)(\d[\d,]*)\b/)?.[1]?.replace(/,/g,'');
  const subscription=/اشتراك|تصريح|welkin|pass|blessing|بركة|express|إمداد|امداد/i.test(title);
  const isPack=!!game&&!!amount&&!subscription;
  const login=game==='genshin'&&!isPack&&/تسجيل\s*(?:الدخول|دخول)/i.test(title);
  const units={genshin:'جينيسيس كريستال',hsr:'أونيريك شارد',zzz:'مونكروم فيلم',wuwa:'لونيت',marvel:'لاتيس'};
  const href=`/-/p${product.id}`;
  const body = <><div className="gq-pack-art"><img className="gq-pack-image" src={productImage(product, game) || PRODUCT_IMAGE_PLACEHOLDER} alt="" loading="lazy" /></div><span className="gq-pack-title">{product.name.split('|')[0].trim()}</span><div className="gq-pack-prices">{regular > price && <del className="gq-price-before">{regular.toLocaleString('ar-SA')} <CurrencySymbol currency="SAR" /></del>}<strong className="gq-price-after">{price.toLocaleString('ar-SA')} <CurrencySymbol currency="SAR" /></strong></div>{selected && <span className="gq-selected-tick">✓</span>}</>;
  if(onSelect)return <button type="button" className="gq-pack" aria-pressed={!!selected} onClick={onSelect}>{body}</button>;
  return <article ref={reveal.ref} style={reveal.style} className={`gf-native-package enhanced-product-card product-block cover gr-card gf-package-card ${reveal.className}`} data-gf-game={game} data-gf-amount={amount}>
    <div className="product-block__thumb relative"><Link href={href} className="thumb-wrapper px-0 flex flex-col" aria-label={product.name}><span className="gf-package-art" aria-hidden="true"><img className="gf-modern-pack-image" src={productImage(product,game) || PRODUCT_IMAGE_PLACEHOLDER} alt="" loading="lazy" decoding="async"/></span></Link></div>
    <div className="relative wide product-block-outer donating-wrap"><div className="product-block__info pb-1"><Link href={href} className={`gf-package-title ${login?'gf-title-login':!isPack?'gf-title-text':''}`}>
      {isPack?<>{(amount==='26160'||/جميع.*باقات/.test(title))&&<small>جميع الباقات</small>}<strong>{amount}</strong><span>{game&&units[game]}</span></>:login?<><small>باقة تسجيل الدخول</small><strong>∞</strong><span>جينيسيس كريستال</span></>:<strong>{title.replace(/^شحن\s*/,'')}</strong>}
    </Link><div className="price-wrapper mb-2.5 px-2"><span className="color-danger text-danger t-red text-primary text-lg font-bold">{price.toLocaleString('en-US')} <CurrencySymbol currency="SAR"/></span>{regular>price&&<small className="before-price pc-t text-sm mx-2 line-through">{regular.toLocaleString('en-US')} <CurrencySymbol currency="SAR"/></small>}</div><Link href={href} className="btn btn--floated btn--add-to-cart gf-card-buy"><span aria-hidden="true">＋</span> أضف إلى السلة</Link></div></div>
  </article>;
}
