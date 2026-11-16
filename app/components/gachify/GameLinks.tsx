import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { ASSETS, GAMES, categoryId } from '../../lib/gachify';

export function GameLinks() {
  const { theme } = useTwilight();
  return <nav className="gr-worlds" aria-label="اختر لعبتك">{GAMES.map(game => <Link key={game.key} href={`/-/c${categoryId(game, theme?.settings)}`} className="gr-world" data-game={game.key}>
    <img className="gr-world-art" src={`${ASSETS}/${game.key === 'marvel' ? 'topup/marvel/tab-banner.webp' : `revamp/${game.key}-category.webp`}`} alt="" loading="lazy" />
    <span className="gr-world-copy"><strong>{game.ar}</strong><bdi>{game.name}</bdi></span><span className="gr-world-arrow">‹</span>
  </Link>)}</nav>;
}
