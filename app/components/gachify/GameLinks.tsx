import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { gameBindings, type GameBinding } from '../../lib/gachifyBlocks';
import { ASSETS } from '../../lib/gachify';
import { useGameTabsAutoscroll } from '../../hooks/useGameTabsAutoscroll';

export function GameLinks({bindings,menu=false}:{bindings?:GameBinding[];menu?:boolean}) {
  const { theme } = useTwilight();
  const configured=bindings??gameBindings(undefined,theme?.settings);
  const {ref:tabs,dragging}=useGameTabsAutoscroll<HTMLElement>();
  return <nav ref={tabs} className={`${menu?'gf-menu-links':'gr-worlds'} ${dragging?'gr-tabs-dragging':''}`} aria-label="اختر لعبتك">{configured.map(({game,category}) => <Link key={game.key} href={`/-/c${category}`} className="gr-world" data-game={game.key}>
    <img className="gr-world-art" src={`${ASSETS}/${game.key === 'marvel' ? 'topup/marvel/tab-banner.webp' : `revamp/${game.key}-category.webp`}`} alt="" loading="lazy" />
    <span className="gr-world-copy"><strong>{game.ar}</strong><bdi>{game.name}</bdi></span><span className="gr-world-arrow">‹</span>
  </Link>)}</nav>;
}
