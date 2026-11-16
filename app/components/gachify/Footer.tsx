import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { HookSlot } from '@salla.sa/twilight-theme-engine/hooks';
import { MadeWithSalla } from '@salla.sa/twilight-theme-engine/layout';
import { SallaPayments } from '@salla.sa/twilight-components-react/payments';
import { FooterDescription, FooterLinksMenu, FooterTrust } from '../layout/Footer';
import { ASSETS } from '../../lib/gachify';

export function GachifyFooter() {
  const {store,theme}=useTwilight();
  const phone=store.contacts?.phone||store.contacts?.mobile||'+966592364379';
  const links=[{name:'رقم الاتصال',url:`tel:${phone}`,icon:'sicon-phone'},{name:'Whatsapp',url:`https://wa.me/${String(store.contacts?.whatsapp||phone).replace(/\D/g,'')}`,icon:'sicon-whatsapp2'},{name:'Instagram',url:String(theme?.settings?.gachify_instagram||'https://www.instagram.com/0Gachify/'),icon:'sicon-instagram'},{name:'TikTok',url:String(theme?.settings?.gachify_tiktok||'https://www.tiktok.com/@0Gachify'),icon:'sicon-tiktok'}];
  return <footer className="store-footer gf-native-footer"><HookSlot name="footer:start"/><div className="footer-container gf-footer-grid"><div className="gr-footer-brand"><Link href="/"><img src={String(theme?.settings?.gachify_logo||`${ASSETS}/revamp/logo.webp`)} alt="Gachify" width="190" height="80" loading="lazy"/></Link><FooterDescription className="gf-footer-description"/><FooterTrust dark centered={false}/></div><FooterLinksMenu inSheet={false} dark className="gr-footer-links" heading="روابط مهمة"/><div className="footer-contact"><h3>خلّك على تواصل</h3><nav className="gr-social-links" aria-label="تواصل مع المتجر">{links.map(item=><a href={item.url} key={item.name} {...(item.url.startsWith('https:')?{target:'_blank',rel:'noopener noreferrer'}:{})}><span className="gr-social-icon"><i className={item.icon} aria-hidden="true"/></span><span className="gr-social-copy"><strong>{item.name}</strong></span><span className="gr-social-arrow" aria-hidden="true">↗</span></a>)}</nav></div></div><div className="gf-footer-bottom"><HookSlot name="copyright" context={{storeName:store.name}} fallback={<span>جميع الحقوق محفوظة <Link href="/">Gachify</Link> © {new Date().getFullYear()} <MadeWithSalla/></span>}/><SallaPayments/></div><HookSlot name="footer:end"/></footer>;
}
