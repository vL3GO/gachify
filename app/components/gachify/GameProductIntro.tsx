import type { Product } from '@salla.sa/twilight-theme-engine/types';
import { ProductDescription } from '../product/ProductDetails';

export function GameProductIntro({product}:{product:Product}) {
  return <>
    {product.description&&<section className="gr-product-description">
      <ProductDescription gameLayout product={{...product,has_read_more:true}}/>
    </section>}
    <header className="gr-form-heading"><h2>بيانات حسابك</h2><p>راجع بيانات الحساب وطريقة الشحن قبل إضافة الباقة.</p></header>
  </>;
}
