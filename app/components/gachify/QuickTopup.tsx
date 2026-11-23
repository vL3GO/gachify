import { useCallback, useEffect, useRef, useState, useId } from 'react';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { product as productApi, parseNextPageToken } from '@salla.sa/twilight-theme-engine/api/product';
import type { Product } from '@salla.sa/twilight-theme-engine/types';
import { SallaProductOptionsCore } from '@salla.sa/twilight-components-react/product-options';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { ASSETS, productImage, accountFields, responsePrice, verificationMatches, type Game, type GameProfile } from '../../lib/gachify';
import { gameBindings, type GameBinding } from '../../lib/gachifyBlocks';
import { PackageCard } from './PackageCard';
import { AccountVerification } from './AccountVerification';
import { GameAccountFields,gameAccountOptions } from './GameAccountFields';

export function QuickTopup({initialGame,initialCategory,bindings,title="الشحن السريع"}: {initialGame?: Game;initialCategory?:number;bindings?:GameBinding[];title?:string}) {
  const headingId=useId();
  const { theme } = useTwilight();
  const configured=bindings??gameBindings(undefined,theme?.settings);
  const games=configured.map(item=>item.game);
  const [game, setGame] = useState<Game | null>(initialGame || null);
  const [mode, setMode] = useState<'regular' | 'tamara' | null>(initialGame ? 'regular' : null);
  const [step, setStep] = useState(initialGame ? 2 : 0);
  const [products, setProducts] = useState<Product[]>([]);
  const [selected, setSelected] = useState<Product | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [query, setQuery] = useState('');
  const [fields, setFields] = useState({uid:'',server:''});
  const [verified, setVerified] = useState<GameProfile | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [price, setPrice] = useState<number | null>(null);
  const [last,setLast] = useState<{game:string;productId:string;mode:'regular'|'tamara'}|null>(null);
  const form = useRef<HTMLFormElement>(null);
  const optionsElement=useRef<{getSelectedOptionsData:()=>Promise<Record<string,unknown>>;validateAndScroll:()=>Promise<boolean>}|null>(null);
  const revision = useRef(0);
  const submitting = useRef(false);
  useEffect(()=>{try{const saved=JSON.parse(localStorage.getItem(`gachify:quick:last-native:${location.hostname}`)||'null');if(saved&&games.some(item=>item.key===saved.game)&&/^\d+$/.test(saved.productId))setLast(saved);}catch{/* private mode */}},[]);
  const optionsRef = useCallback((element: {setOptionsData?: (options: never[]) => void;getSelectedOptionsData:()=>Promise<Record<string,unknown>>;validateAndScroll:()=>Promise<boolean>} | null) => { optionsElement.current=element; element?.setOptionsData?.(gameAccountOptions(selected?.options).other as never[]); }, [selected]);
  const binding=configured.find(item=>item.game.key===game?.key);
  const category = initialCategory || (mode==='tamara'?binding?.installments:binding?.category) || 0;
  const productIds=mode==='tamara'?binding?.installmentProducts:binding?.products;
  const productSignature=(productIds??[]).join(',');
  useEffect(() => {
    const controller = new AbortController();
    setSelected(null); setFields({uid:'',server:''}); setVerified(null); setConfirmed(false); setQuery(''); setPrice(null);
    if (!game || !mode) return () => controller.abort();
    setLoading(true); setMessage(''); setProducts([]);
    void (async () => {
      try {
        const all: Product[] = [];
        let next:string|null=null;
        for (let page=1; page<=10; page++) {
          const response = await productApi.list({source:productIds?.length?'selected':'categories',sourceValue:productIds?.length?productIds:[category],perPage:100,...(next?parseNextPageToken(next):{}),signal:controller.signal});
          all.push(...response.items); if (!response.next) break;
          next=response.next;
        }
        if (!controller.signal.aborted) setProducts(Array.from(new Map(all.map(item => [String(item.id),item])).values()).filter(item => !item.is_out_of_stock && (!!initialGame || !/تسجيل\s*(?:الدخول|دخول)|login/i.test(item.name))));
      } catch { if (!controller.signal.aborted) setMessage('تعذر تحميل الباقات. اختر اللعبة للمحاولة مجددًا.'); }
      finally { if (!controller.signal.aborted) setLoading(false); }
    })();
    return () => controller.abort();
  }, [game, mode, category, productSignature]);
  async function chooseProduct(item: Pick<Product,'id'>) {
    const version = ++revision.current; setLoading(true); setMessage('');
    try {
      const details = await productApi.find(String(item.id));
      if (revision.current !== version) return;
      setSelected(details); setFields({uid:'',server:''}); setVerified(null); setConfirmed(false); setPrice(Number(details.is_on_sale?details.sale_price??details.price:details.price)); setStep(3);
    } catch { if (revision.current === version) setMessage('تعذر تحميل بيانات الباقة. حاول مجددًا.'); }
    finally { if (revision.current === version) setLoading(false); }
  }
  const needsVerification = !!selected?.options?.some(option => /uid|رقم\s*اللاعب/i.test(String((option as {name?:string}).name || ''))) && !/تسجيل\s*(?:الدخول|دخول)|login/i.test(selected?.name || '');
  function updateFields() { if (form.current) { const next=accountFields(form.current,selected?.options); if(next.uid!==fields.uid||next.server!==fields.server){setFields(next);setConfirmed(false);} } }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || !game || busy || submitting.current) return;
    if (needsVerification && (!verificationMatches(verified,game.key,fields) || !confirmed)) {setMessage('تحقق من الحساب وأكد بياناته قبل الإضافة.');return;}
    const checkout=(event.nativeEvent as SubmitEvent).submitter?.getAttribute('data-checkout')==='true';
    const target=event.currentTarget;
    submitting.current=true; setMessage('');
    const expected=revision.current;
    try {
      const sdk=window.salla;
      if(!sdk)throw new Error('جاري تجهيز المتجر. حاول مجددًا.');
      if(optionsElement.current&&!await optionsElement.current.validateAndScroll())return;
      const data={id:Number(selected.id),quantity:1,options:await optionsElement.current?.getSelectedOptionsData()||{}};
      // These two controls are React-owned; include their form values alongside the SDK options.
      const accountOptions=gameAccountOptions(selected.options);
      const formData=new FormData(target);
      for(const option of [accountOptions.uid,accountOptions.server])if(option)data.options[String(option.id)]=formData.get(`options[${option.id}]`)||'';
      if(expected!==revision.current)throw new Error('تغيّرت البيانات. أعد الاختيار.');
      setBusy(true);
      const pricing=sdk.product as unknown as {getPrice:(payload:typeof data)=>Promise<unknown>};
      const current=responsePrice(await pricing.getPrice(data));
      if(expected!==revision.current)throw new Error('تغيّرت البيانات. أعد الاختيار.');
      if(needsVerification&&!verificationMatches(verified,game.key,fields))throw new Error('انتهت صلاحية التحقق. تحقق من الحساب مجددًا.');
      if (price !== null && current !== price) {setPrice(current); setMessage('تغيّر السعر. راجع السعر الجديد ثم أضف الباقة مجددًا.');return;}
      const result:unknown=await sdk.cart.addItem(data);
      if (result&&typeof result==='object'&&'success' in result&&result.success===false) throw new Error('تعذرت إضافة الباقة إلى السلة.');
      setMessage('تمت إضافة الباقة إلى السلة ✓');
      setStep(4);
      // Never persist login credentials or submitted option fields.
      const repeat={game:game.key,productId:String(selected.id),mode:mode||'regular' as const};
      setLast(repeat);
      try { localStorage.setItem(`gachify:quick:last-native:${location.hostname}`,JSON.stringify(repeat)); } catch { /* private mode */ }
      if(checkout)await sdk.cart.submit();
    } catch(error) {setMessage(error instanceof Error ? error.message : 'تعذرت الإضافة. حاول مجددًا.');}
    finally {submitting.current=false;setBusy(false);}
  }
  const labels=['اختيار اللعبة','آلية الشحن','اختيار الباقة','بيانات الحساب','الدفع'];
  return <section className="gq gr-inline-quick gf-quick-topup" aria-labelledby={headingId}><div className="gq-panel"><div className="gq-head"><h3 id={headingId}>{title}</h3>
    <ol className="gq-steps">{labels.map((label,index)=><li key={label} className={step===index?'is-active':step>index?'is-done':''}><button className="gq-step-link" type="button" disabled={index>step||busy} onClick={()=>setStep(index)}><span>{index+1}</span>{label}</button></li>)}</ol></div>
    {step===0 && <><div className="gq-games">{games.map(item=><button className="gq-game" type="button" key={item.key} aria-pressed={game?.key===item.key} onClick={()=>{revision.current++;setGame(item);setMode(null);setStep(1);}}><img src={`${ASSETS}/${item.key==='marvel'?'topup/marvel/logo.webp':`topup/static/icons/${item.key}.webp`}`} alt="" /><bdi>{item.name}</bdi></button>)}</div><button type="button" className="gq-repeat" disabled={!last} title="آخر باقة أضفتها للسلة على هذا الجهاز" onClick={()=>{if(!last)return;const previous=games.find(item=>item.key===last.game);if(!previous)return;revision.current++;setGame(previous);setMode(last.mode);void chooseProduct({id:Number(last.productId)});}}>↻ كرر آخر باقة</button></>}
    {step===1 && <div className="gq-methods" aria-label="اختيار آلية الشحن"><button className="gq-method-choice" type="button" onClick={()=>{setMode('regular');setStep(2);}}>عادي</button><button className="gq-method-choice" type="button" onClick={()=>{setMode('tamara');setStep(2);}}>تمارا</button></div>}
    {step>0&&<div className="gq-navigation"><button className="gq-back" type="button" disabled={busy} onClick={()=>setStep(value=>Math.max(0,value-1))}>← رجوع</button>{step>=3&&selected&&<div className="gq-account-pack"><div className="gq-pack-art"><img className="gq-pack-image" src={productImage(selected,game?.key)} alt=""/></div><div className="gq-account-pack-text"><strong>{selected.name.split("|")[0]}</strong></div><button className="gq-change-pack" type="button" disabled={busy} onClick={()=>setStep(2)}>تغيير</button></div>}</div>}
    <div className="gq-stage" hidden={step<2}>
    {step===2 && <><label className="gq-label" htmlFor={`${headingId}-search`}>اختر الباقة</label><input id={`${headingId}-search`} type="search" className="gq-pack-search gq-search" aria-label="البحث عن باقة" placeholder="ابحث عن الباقة أو عدد العملات" value={query} onChange={event=>setQuery(event.target.value)} /><div className="gq-packs" aria-busy={loading}>{loading?<p>جاري تحميل الباقات…</p>:products.filter(item=>item.name.toLowerCase().includes(query.toLowerCase())).map(item=><PackageCard key={item.id} product={item} game={game?.key} selected={item.id===selected?.id} onSelect={()=>void chooseProduct(item)} />)}{!loading&&!products.length&&<p>لا توجد باقات متاحة حاليًا.</p>}</div></>}
    {selected && game && <form ref={form} className="gq-form" hidden={step!==3} onChange={updateFields} onSubmit={submit}><input type="hidden" name="id" value={selected.id} /><input type="hidden" name="quantity" value="1" /><fieldset disabled={busy}><div className="gq-account-title"><h4>بيانات حساب اللعبة</h4><span>خطوة أخيرة</span></div><div className="gq-account-entry" hidden={needsVerification&&!!verified&&confirmed}>{gameAccountOptions(selected.options).other.length>0&&<SallaProductOptionsCore key={selected.id} ref={optionsRef} options={JSON.stringify(gameAccountOptions(selected.options).other)} productId={selected.id} productAvailable={!selected.is_out_of_stock} />}<GameAccountFields key={selected.id} product={selected} game={game.key} profile={verified} onChange={next=>{setFields(next);setConfirmed(false);}}/>
      {needsVerification&&<AccountVerification game={game.key} {...fields} guide onVerified={setVerified} onContinue={()=>setConfirmed(true)}/>}
      </div>
      <div className="gq-purchase" hidden={needsVerification&&(!verified||!confirmed)}>{verified&&<div className="gq-summary"><strong>{verified.username}</strong><bdi>{verified.uid} · {verified.server}</bdi></div>}<div className="gq-actions"><div className="gq-total"><span>الإجمالي</span><strong>{price?.toLocaleString('ar-SA')} ر.س</strong></div><button type="submit" className="gq-add" disabled={busy || (needsVerification&&(!verified||!confirmed))}>{busy?'جاري الإضافة…':'أضف للسلة ←'}</button><button type="submit" className="gq-buy" data-checkout="true" disabled={busy || (needsVerification&&(!verified||!confirmed))}>الشراء الآن</button></div>{needsVerification&&<button className="gq-edit" type="button" onClick={()=>setConfirmed(false)}>تعديل بيانات الحساب</button>}</div></fieldset></form>}
    {step===4&&selected&&<div className="gq-success"><strong>✓ أُضيفت الباقة للسلة</strong><p>{selected.name.split('|')[0]}</p>{verified&&<p>{verified.username} · <bdi>{verified.uid}</bdi> · {verified.server}</p>}<Link className="gq-add" href="/cart">متابعة الدفع من السلة</Link><button type="button" onClick={()=>{setStep(0);setSelected(null);}}>شحن باقة أخرى</button></div>}
    </div>
    <p className="gq-status" role="status" aria-live="polite">{message || ['اختر لعبتك لنبدأ.','اختر آلية الشحن: عادي أو تمارا.','اختر الباقة المناسبة لحسابك.','أكمل بيانات الحساب ثم اضغط تحقق.',''][step]}</p>
  </div></section>;
}
