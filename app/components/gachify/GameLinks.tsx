import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { gameBindings, type GameBinding } from '../../lib/gachifyBlocks';
import { ASSETS } from '../../lib/gachify';
import { useGameTabsAutoscroll, type TabMotion } from '../../hooks/useGameTabsAutoscroll';
import tamaraLogo from '../../assets/tamara.svg';

export function GameLinks({bindings,menu=false,categoryNavigation=false,motion}:{bindings?:GameBinding[];menu?:boolean;categoryNavigation?:boolean;motion?:TabMotion}) {
  const { theme } = useTwilight();
  const configured=bindings??gameBindings(undefined,theme?.settings);
  const {ref:tabs,dragging}=useGameTabsAutoscroll<HTMLElement>({...motion,autoplay:!menu&&(motion?.autoplay??true),draggable:!menu&&(motion?.draggable??true)});
  const links=categoryNavigation?[...configured.map(item=>({...item,tamara:false})),...configured.map(item=>({...item,category:item.installments,tamara:true}))]:configured.map(item=>({...item,tamara:false}));
  return <nav ref={tabs} className={`${menu?'gf-menu-links':'gr-worlds'} ${dragging?'gr-tabs-dragging':''}`} aria-label="اختر لعبتك">{links.map(({game,category,tamara}) => <Link key={`${game.key}-${tamara}`} href={`/-/c${category}`} className={`gr-world ${tamara?'gf-tamara-category':''}`} data-game={game.key}>
    <img className="gr-world-art" src={`${ASSETS}/${game.key === 'marvel' ? 'topup/marvel/tab-banner.webp' : `revamp/${game.key}-category.webp`}`} alt="" loading="lazy" />
    {tamara&&<span className="gf-category-tamara-ribbon"><img src={tamaraLogo} alt="تمارا"/></span>}<span className="gr-world-copy"><strong>{game.ar}</strong><bdi>{game.name}</bdi></span><span className="gr-world-arrow">‹</span>
  </Link>)}</nav>;
}
