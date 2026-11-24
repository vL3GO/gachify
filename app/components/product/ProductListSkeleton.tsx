/** Native pending state while the catalog data or route chunk is loading. */
export function ProductListSkeleton() {
  return <section className="gf-catalog-pending" role="status" aria-live="polite"><span>جاري تحميل المنتجات…</span></section>;
}
