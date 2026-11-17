import type { Product } from '@salla.sa/twilight-theme-engine/types';
import { ProductDescription } from '../product/ProductDetails';

export function GameProductIntro({product}:{product:Product}) {
  return <>
    <section className="gr-product-description">
      {product.description ? <ProductDescription product={{...product,has_read_more:true}}/> : <div className="gf-game-instructions"><h2>💎 اشحن وأنت متطمن مع Gachify ✅</h2><h3>🔹 كيف تتم عملية الشحن؟</h3><ol><li>أدخل الـ UID ونوع السيرفر.</li><li>أكمل عملية الدفع.</li><li>راجع بيانات الحساب وطريقة الشحن قبل إتمام الطلب.</li></ol></div>}
    </section>
    <header className="gr-account-heading"><h2>بيانات حسابك</h2><p>راجع بيانات الحساب وطريقة الشحن قبل إضافة الباقة.</p></header>
  </>;
}
