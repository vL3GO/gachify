import { useRouterState } from '@tanstack/react-router';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { ASSETS, GAMES, categoryId,type Game } from '../../lib/gachify';
import { GameLinks } from './GameLinks';

export function CategoryIntro({game:provided}:{game?:Game}={}) {
  const pathname=useRouterState({select:state=>state.location.pathname});
  const {theme}=useTwilight();const id=Number(pathname.match(/\/c(\d+)/)?.[1]);
  const game=provided??GAMES.find(item=>categoryId(item,theme?.settings)===id||categoryId(item,theme?.settings,true)===id);
  if(!game)return null;
  if(theme?.settings?.gachify_category_intro===false)return null;
  const currency={genshin:'جينيسيس كريستال',hsr:'ونيرك شارد',zzz:'مونكروم',wuwa:'لونيت',marvel:'لاتيس'}[game.key];
  return <div className="gf-category-intro"><section id="gr-category-hero" className="gf-category-banner" data-game={game.key} style={{'--gf-category-border':game.color} as React.CSSProperties}><img className="gf-category-art" src={`${ASSETS}/topup/modern/banners/${game.key}${game.key==='wuwa'?'-scene-v2.webp?v=20261011c':'-scene.webp?v=20261011'}`} alt=""/><img className="gf-category-wordmark" src={`${ASSETS}/topup/modern/banners/${game.key}-home-logo.webp?v=20261011b`} alt=""/><h1>{game.name}</h1><p>اشحن {currency} في {game.name}. اختر باقتك وراجع تفاصيل المنتج قبل الشراء.</p></section>{theme?.settings?.gachify_category_links!==false&&<GameLinks categoryNavigation/>}</div>;
}
