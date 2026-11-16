import { useState } from 'react';
import type { Product, ProductOption } from '@salla.sa/twilight-theme-engine/types';
import { useGameAccounts } from '../../hooks/useGameAccounts';
import { region, type GameKey, type GameProfile } from '../../lib/gachify';

export function gameAccountOptions(options:ProductOption[]|undefined) {
  const uid=options?.find(option=>/^(uid|رقم\s*اللاعب|معرف\s*اللاعب)$/i.test(option.name.trim()));
  const server=options?.find(option=>/السيرفر|server|المنطقة/i.test(option.name));
  return {uid,server,other:(options||[]).filter(option=>option!==uid&&option!==server)};
}

export function GameAccountFields({product,game,profile,onChange}: {product:Product;game:GameKey;profile:GameProfile|null;onChange?:(fields:{uid:string;server:string})=>void}) {
  const {uid:uidOption,server:serverOption}=gameAccountOptions(product.options);
  const [uid,setUid]=useState(''),[serverValue,setServerValue]=useState('');
  const {accounts,message,save,remove,pending}=useGameAccounts(game);
  const [deleting,setDeleting]=useState('');
  if(!uidOption&&!serverOption)return null;
  const values=serverOption?.details?.length?serverOption.details:serverOption?.values||[];
  const selectedServer=values.find(value=>String(value.id)===serverValue)?.name||'';
  return <div className="gachify-game-account-fields">
    {!!accounts.length&&<label>حساباتك المحفوظة<select value="" onChange={event=>{const selected=accounts[Number(event.target.value)];if(!selected)return;const server=values.find(value=>region(value.name)===region(selected.server));if(!server)return;setUid(selected.uid);setServerValue(String(server.id));onChange?.({uid:selected.uid,server:server.name});}}><option value="">استخدم حسابًا محفوظًا</option>{accounts.map((item,index)=><option key={item.uid} value={index}>{item.name||item.uid} · {item.server}</option>)}</select></label>}
    {uidOption&&<label htmlFor={`gf-uid-${product.id}`}>{uidOption.name}<input id={`gf-uid-${product.id}`} name={`options[${uidOption.id}]`} type="text" inputMode="numeric" autoComplete="off" required={uidOption.required} value={uid} onChange={event=>{setUid(event.target.value);onChange?.({uid:event.target.value,server:selectedServer});}}/></label>}
    {serverOption&&<label htmlFor={`gf-server-${product.id}`}>{serverOption.name}<select id={`gf-server-${product.id}`} name={`options[${serverOption.id}]`} required={serverOption.required} value={serverValue} onChange={event=>{setServerValue(event.target.value);onChange?.({uid,server:values.find(value=>String(value.id)===event.target.value)?.name||''});}}><option value="">اختر السيرفر الصحيح لحسابك</option>{values.map(value=><option key={value.id} value={value.id}>{value.name}</option>)}</select></label>}
    {profile&&profile.uid===uid&&region(profile.server)===region(selectedServer)&&<button type="button" className="gq-save" disabled={pending} onClick={()=>void save({game,uid,server:selectedServer,name:profile.username.slice(0,60)})}>حفظ الحساب للشحن القادم</button>}
    {!!accounts.length&&<details className="gf-saved-account-manager"><summary>إدارة الحسابات المحفوظة</summary>{accounts.map(item=><div key={item.uid}><span>{item.name||item.uid} · <bdi>{item.uid}</bdi> · {item.server}</span>{deleting===item.uid?<><span>حذف الحساب المحفوظ؟</span><button type="button" disabled={pending} onClick={()=>void remove(item).then(()=>setDeleting(''))}>تأكيد الحذف</button><button type="button" onClick={()=>setDeleting('')}>إلغاء</button></>:<button type="button" disabled={pending} aria-label={`حذف الحساب المحفوظ ${item.uid}`} onClick={()=>setDeleting(item.uid)}>حذف</button>}</div>)}</details>}
    <p role="status" className="gf-saved-account-message">{message}</p>
  </div>;
}
