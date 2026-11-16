import type { Product } from '@salla.sa/twilight-theme-engine/types';
import { Link, CurrencySymbol } from '@salla.sa/twilight-theme-engine/common';
import { productImage, type GameKey } from '../../lib/gachify';

export function PackageCard({ product, game, selected, onSelect }: {product: Product; game?: GameKey; selected?: boolean; onSelect?: () => void}) {
  const price = Number(product.is_on_sale ? product.sale_price ?? product.price : product.price);
  const regular = Number(product.regular_price);
  const body = <><div className="gq-pack-art"><img className="gq-pack-image" src={productImage(product, game)} alt="" loading="lazy" /></div><span className="gq-pack-title">{product.name.split('|')[0].trim()}</span><div className="gq-pack-prices">{regular > price && <del className="gq-price-before">{regular.toLocaleString('ar-SA')} <CurrencySymbol currency="SAR" /></del>}<strong className="gq-price-after">{price.toLocaleString('ar-SA')} <CurrencySymbol currency="SAR" /></strong></div>{selected && <span className="gq-selected-tick">✓</span>}</>;
  return onSelect ? <button type="button" className="gq-pack" aria-pressed={!!selected} onClick={onSelect}>{body}</button> : <Link className="gq-pack gr-card" href={`/-/p${product.id}`}>{body}</Link>;
}
