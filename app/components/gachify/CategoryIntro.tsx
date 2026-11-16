import { useRouterState } from '@tanstack/react-router';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { ASSETS, GAMES, categoryId } from '../../lib/gachify';
import { GameLinks } from './GameLinks';

export function CategoryIntro() {
  const pathname=useRouterState({select:state=>state.location.pathname});
  const {theme}=useTwilight();const id=Number(pathname.match(/\/c(\d+)/)?.[1]);
  const game=GAMES.find(item=>categoryId(item,theme?.settings)===id||categoryId(item,theme?.settings,true)===id);
  if(!game)return null;
  if(theme?.settings?.gachify_category_intro===false)return null;
  return <div className="gf-category-intro"><section id="gr-category-hero" className="gr-category-hero" data-game={game.key}><img className="gr-category-art" src={`${ASSETS}/topup/modern/banners/${game.key}${game.key==='wuwa'?'-scene-v2.webp?v=20261011c':'-scene.webp?v=20261011'}`} alt=""/><h1>{game.name}</h1><p>اختر باقتك وراجع تفاصيل المنتج قبل الشراء.</p></section>{theme?.settings?.gachify_category_links!==false&&<GameLinks/>}</div>;
}
