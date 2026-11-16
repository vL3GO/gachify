import { useEffect, useState } from 'react';
import { pityLooks, type Wish } from '../../lib/gachifyPity';

export function WishRow({wish,game}:{wish:Wish;game:string}) {
  const [image,setImage]=useState<string|null>(null);
  useEffect(()=>{let active=true;setImage(null);if(wish.rank>=4)void pityLooks.imageUrl(game,wish.name).then(url=>{if(active)setImage(url);}).catch(()=>{});return()=>{active=false;};},[game,wish.name,wish.rank]);
  return <article className={`gp-row rank-${wish.rank}`}>{image&&<img src={image} alt="" loading="lazy" width="44" height="44" onError={()=>setImage(null)}/>}<strong>{wish.name}</strong><bdi className="gp-rarity" data-rarity={wish.rank}>{wish.rank}★</bdi><time>{wish.time}</time></article>;
}
