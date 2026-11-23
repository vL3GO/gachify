import {ASSETS} from '../../lib/gachify';

export const DEFAULT_INTRO_LOGO=`${ASSETS}/revamp/logo.webp`;

export function StoreIntro({logo=DEFAULT_INTRO_LOGO}:{logo?:string}) {
  return <div className="gf-store-intro" aria-hidden="true"><div className="gf-store-intro-mark"><img className="gf-store-intro-logo" src={logo} alt="" width="260" height="110" decoding="async" fetchPriority="high"/></div></div>;
}
