import { useContentReveal } from './StoreEffects';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { Hero } from './Hero';
import { QuickTopup } from './QuickTopup';
import { GamePackages } from './Home';
import { GameLinks } from './GameLinks';
import { RecentOrder } from './RecentOrder';
import { gameBindings } from '../../lib/gachifyBlocks';

type Data=Record<string,unknown>;
type Props={data:Data};
function motion(data:Data){return {autoplay:data.autoplay!==false,draggable:data.draggable!==false,interval:typeof data.interval==='number'?data.interval:undefined};}
function text(raw:unknown,fallback=''){return typeof raw==='string'?raw:fallback;}
export function AnnouncementBlock({data}:Props){const message=text(data.text);if(!message)return null;return <div className="gachify-announcement" role="region" aria-label="إعلانات المتجر"><span className="sr-only">{message}</span><div className="gf-announcement-track" aria-hidden="true">{Array.from({length:12},(_,i)=><span key={i}><i className="sicon-shopping-cart"/>{message}</span>)}</div></div>;}
export function HeroBlock({data}:Props){return <Hero {...motion(data)} title={text(data.title)} subtitle={text(data.subtitle)} buttonText={text(data.button_text)} buttonUrl={text(data.button_url,'#gr-games')} image={text(data.image)||undefined}/>;}
export function QuickTopupBlock({data}:Props){const {theme}=useTwilight();return <div className="gr-quick"><QuickTopup key={JSON.stringify(data.games)} title={text(data.title,'الشحن السريع')} bindings={gameBindings(data.games,theme?.settings)}/></div>;}
export function PackagesBlock({data}:Props){const {theme}=useTwilight();return <GamePackages motion={motion(data)} key={JSON.stringify(data.games)} title={text(data.title)} installments={data.installments===true} bindings={gameBindings(data.games,theme?.settings)}/>;}
export function GameLinksBlock({data}:Props){const {theme}=useTwilight();return <GameLinks motion={motion(data)} bindings={gameBindings(data.games,theme?.settings)}/>;}
export function SeparatorBlock(){return <div className="gr-section-divider" aria-hidden="true"><span>✦</span></div>;}
export function ImageBannerBlock({data}:Props){const reveal=useContentReveal<HTMLDivElement>();const image=text(data.image);if(!image)return null;const body=<img src={image} alt={text(data.alt)} loading="lazy"/>;return <div ref={reveal.ref} style={reveal.style} className={`gf-installment-banner ${reveal.className}`}>{text(data.url)?<Link href={text(data.url)}>{body}</Link>:body}</div>;}
export function HelpBlock({data}:Props){const heading=useContentReveal<HTMLHeadingElement>();const rows=Array.isArray(data.questions)?data.questions:[];return <section id="gr-help" className="gr-help"><span className="gr-eyebrow">{text(data.eyebrow)}</span><h2 {...heading}>{text(data.title)}</h2>{rows.map((row:Data,i:number)=><details key={i}><summary>{text(row.question??row['questions.question'])}</summary><p>{text(row.answer??row['questions.answer'])}</p></details>)}</section>;}
export function RecentOrderBlock(){return <RecentOrder/>;}
export const GachifyBlocks={
 'gachify-announcement':AnnouncementBlock,'gachify-hero':HeroBlock,'gachify-quick-topup':QuickTopupBlock,
 'gachify-packages':PackagesBlock,'gachify-game-links':GameLinksBlock,'gachify-separator':SeparatorBlock,
 'gachify-image-banner':ImageBannerBlock,'gachify-help':HelpBlock,'gachify-recent-order':RecentOrderBlock,
};
