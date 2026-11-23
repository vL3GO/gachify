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
  const [saveChecked,setSaveChecked]=useState(false);
  if(!uidOption&&!serverOption)return null;
  const values=serverOption?.details?.length?serverOption.details:serverOption?.values||[];
  const selectedServer=values.find(value=>String(value.id)===serverValue)?.name||'';
  return <div className="gachify-game-account-fields">
    {serverOption&&<fieldset className="gf-account-server"><legend>{serverOption.name}{serverOption.required&&<span aria-hidden="true"> *</span>}</legend><p>الرجاء اختيار السيرفر الصحيح:</p><div className="gr-server-grid">{values.map(value=><label className="gr-server-choice" key={value.id}><input type="radio" name={`options[${serverOption.id}]`} required={serverOption.required} value={value.id} checked={serverValue===String(value.id)} onChange={()=>{setServerValue(String(value.id));onChange?.({uid,server:value.name});}}/><span>{value.name}</span></label>)}</div></fieldset>}
    <div className="gf-account-uid">
      {uidOption&&<label htmlFor={`gf-uid-${product.id}`}>{uidOption.name}{uidOption.required&&<span aria-hidden="true"> *</span>}<small>تأكد من الـUID قبل إتمام الطلب.</small><input id={`gf-uid-${product.id}`} name={`options[${uidOption.id}]`} type="text" inputMode="numeric" autoComplete="off" placeholder="تأكد من الـUID قبل إتمام الطلب." required={uidOption.required} value={uid} onChange={event=>{setUid(event.target.value);onChange?.({uid:event.target.value,server:selectedServer});}}/></label>}
    </div>
    <label className="gf-account-saved" hidden={!accounts.length}><span className="sr-only">حساباتك المحفوظة</span><select value="" onChange={event=>{if(event.target.value==='')return;const selected=accounts[Number(event.target.value)];if(!selected)return;const server=values.find(value=>region(value.name)===region(selected.server));if(!server)return;setUid(selected.uid);setServerValue(String(server.id));onChange?.({uid:selected.uid,server:server.name});}}><option value="">اختر حسابًا محفوظًا</option>{accounts.map((item,index)=><option key={item.uid} value={index}>{item.name||item.uid} · {item.server}</option>)}</select></label>
    <label className="gf-account-save" hidden={!profile}><input type="checkbox" checked={saveChecked&&!!profile&&profile.uid===uid&&region(profile.server)===region(selectedServer)} disabled={pending||!profile||profile.uid!==uid||region(profile.server)!==region(selectedServer)} onChange={event=>{setSaveChecked(event.target.checked);if(event.target.checked&&profile)void save({game,uid,server:selectedServer,name:profile.username.slice(0,60)});}}/><span>حفظ هذا الحساب</span></label>
    {!!accounts.length&&<details className="gf-saved-account-manager"><summary>إدارة الحسابات المحفوظة</summary>{accounts.map(item=><div key={item.uid}><span>{item.name||item.uid} · <bdi>{item.uid}</bdi> · {item.server}</span>{deleting===item.uid?<><span>حذف الحساب المحفوظ؟</span><button type="button" disabled={pending} onClick={()=>void remove(item).then(()=>setDeleting(''))}>تأكيد الحذف</button><button type="button" onClick={()=>setDeleting('')}>إلغاء</button></>:<button type="button" disabled={pending} aria-label={`حذف الحساب المحفوظ ${item.uid}`} onClick={()=>setDeleting(item.uid)}>حذف</button>}</div>)}</details>}
    <p role="status" className="gf-saved-account-message">{message}</p>
  </div>;
}
