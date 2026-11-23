import {useTwilight} from '@salla.sa/twilight-theme-engine/providers';
import {ASSETS} from '../../lib/gachify';

export function StoreIntro() {
  const {theme}=useTwilight();
  const logo=typeof theme?.settings?.gachify_logo==='string'?theme.settings.gachify_logo:`${ASSETS}/revamp/logo.webp`;
  return <div className="gf-store-intro" aria-hidden="true"><div className="gf-store-intro-mark"><img className="gf-store-intro-logo" src={logo} alt="" width="260" height="110" decoding="async" fetchPriority="high"/></div></div>;
}
