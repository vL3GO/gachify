import { HookSlot } from '@salla.sa/twilight-theme-engine/hooks/HookSlot';
import { useEffect, useRef, useState } from 'react';
import { pityData, pityImport, pityLooks, type WishAccount } from '../../lib/gachifyPity';
import { PityGoal } from './PityGoal';
import { PityCommunity } from './PityCommunity';
import { WishRow } from './WishRow';
import { gachifyApi } from '../../lib/gachifyApi';

const KEY='gachify:wishes:v1';
const defaultPool=(account:WishAccount)=>Object.keys(pityData.games[account.game].banners).find(pool=>pityLooks.isLimited(account.game,pool)&&account.list.some(wish=>wish.banner===pool))||account.list[0]?.banner||Object.keys(pityData.games[account.game].banners)[0];
export const pityHead=()=>({meta:[{title:'سجل السحبات | Gachify'},{name:'description',content:'استورد سجل سحباتك وراجع عداد الضمان وإحصائيات حسابك في Gachify.'}]});
export function GachifyPity() {
  const [accounts,setAccounts]=useState<WishAccount[]>([]),[selected,setSelected]=useState(''),[game,setGame]=useState('genshin'),[pool,setPool]=useState('301');
  const [uid,setUid]=useState(''),[url,setUrl]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[loaded,setLoaded]=useState(false);
  const [tab,setTab]=useState('history');const request=useRef<AbortController|null>(null);
  const [limit,setLimit]=useState(100);
  const [deleting,setDeleting]=useState(false);
  const importing=useRef(false);
  useEffect(()=>setLimit(100),[selected,pool,tab]);
  useEffect(()=>{try{const stored=JSON.parse(localStorage.getItem(KEY)||'null');if(stored){const parsed=pityData.parse(stored);setAccounts(parsed);setSelected(parsed[0]?.key||'');if(parsed[0])setPool(defaultPool(parsed[0]));}}catch{setMessage('تعذر قراءة النسخة المحلية. استورد نسخة احتياطية.');}setLoaded(true);return()=>request.current?.abort();},[]);
  const account=accounts.find(item=>item.key===selected);
  const activeGame=account?.game||game;
  const list=account?.list.filter(item=>item.banner===pool)||[];
  const stats=pityData.stats(list);
  function updateAccount(next:WishAccount) {
    if(importing.current)return;
    try {const updated=accounts.map(item=>item.key===next.key?next:item);localStorage.setItem(KEY,JSON.stringify({format:'gachify-wishes',version:1,accounts:updated}));setAccounts(updated);setMessage('تم حفظ العداد.');}
    catch {setMessage('تعذر حفظ التعديل؛ تحقق من مساحة التخزين في المتصفح.');}
  }
  function removeAccount() {
    if(!account||importing.current)return;
    try {const next=accounts.filter(item=>item.key!==account.key);localStorage.setItem(KEY,JSON.stringify({format:'gachify-wishes',version:1,accounts:next}));setAccounts(next);setSelected(next[0]?.key||'');if(next[0])setPool(defaultPool(next[0]));setDeleting(false);setMessage('تم حذف السجل المحلي للحساب.');}
    catch{setMessage('تعذر حذف السجل من تخزين المتصفح.');}
  }
  function save(incoming:WishAccount[]) {
    const result=pityData.merge(accounts,incoming);
    // Save first: a full browser store must never look like a successful import.
    localStorage.setItem(KEY,JSON.stringify({format:'gachify-wishes',version:1,accounts:result.accounts}));
    setAccounts(result.accounts);setSelected(incoming[0]?.key||selected);if(incoming[0])setPool(defaultPool(incoming[0]));setMessage(`تمت إضافة ${result.added} سحبة. السجلات المكررة: ${result.duplicates}.`);
  }
  async function importFile(file:File|undefined) {
    if(!file||importing.current)return;if(file.size>15000000){setMessage('الملف أكبر من الحد المدعوم.');return;}
    const controller=new AbortController();request.current=controller;importing.current=true;setBusy(true);
    try{const raw=await file.text();if(!controller.signal.aborted)save(pityData.parse(JSON.parse(raw),game,uid));}catch(error){if(!controller.signal.aborted)setMessage(error instanceof Error?error.message:'تعذر استيراد الملف.');}
    finally{if(request.current===controller){importing.current=false;setBusy(false);}}
  }
  async function importLink() {
    if(importing.current)return;importing.current=true;
    request.current?.abort();const controller=new AbortController();request.current=controller;setBusy(true);setMessage('جاري الاستيراد…');
    try{const result=await pityImport.collect(game,url,{endpoint:gachifyApi('pity-import.php'),signal:controller.signal,onProgress:progress=>setMessage(`تم جلب ${progress.count} سحبة · البانر ${progress.index}/${progress.banners}`)});if(!controller.signal.aborted){save(pityData.parse({...result,list:result.list},game));setUrl('');}}
    catch(error){if(!controller.signal.aborted)setMessage(error instanceof Error?error.message:'تعذر الاستيراد.');}
    finally{if(request.current===controller){importing.current=false;setBusy(false);}}
  }
  function exportFile() {
    const data=URL.createObjectURL(new Blob([JSON.stringify({format:'gachify-wishes',version:1,accounts},null,2)],{type:'application/json'}));
    // The download link is rendered by React and the object URL is revoked afterwards.
    setDownload(data);
  }
  const [download,setDownload]=useState('');
  useEffect(()=>()=>{if(download)URL.revokeObjectURL(download);},[download]);
  return <><HookSlot name="page:start" context={{page:{slug:'pity',title:'سجل السحبات'}}}/><section className="gp gachify-pity" dir="rtl"><header className="gp-head"><span className="gr-eyebrow">سجلك، بوضوح</span><h1>سجل السحبات</h1><p>استورد سجلك وراجع عداد الضمان وإحصائيات حسابك.</p></header>{account&&<PityGoal key={`${account.key}:${pool}`} account={account} pool={pool} stats={stats} onSave={updateAccount}/>}<div className="gp-toolbar"><select aria-label="الحساب" disabled={busy||deleting} value={selected} onChange={event=>{setSelected(event.target.value);const entry=accounts.find(item=>item.key===event.target.value);setPool(entry?defaultPool(entry):Object.keys(pityData.games[game].banners)[0]);}}><option value="">اختر الحساب</option>{accounts.map(item=><option key={item.key} value={item.key}>{pityData.games[item.game].ar} · {item.uid}</option>)}</select><button type="button" disabled={!account||busy} onClick={()=>setDeleting(true)}>حذف سجل الحساب</button><button type="button" onClick={exportFile} disabled={!accounts.length}>تصدير نسخة احتياطية</button>{download&&<a href={download} download="gachify-wishes.json">تنزيل النسخة الاحتياطية</a>}</div>
    {deleting&&<div className="gp-delete-confirm" role="group" aria-label="تأكيد حذف السجل"><p>حذف سجل هذا الحساب من الجهاز؟ تحتاج نسخة احتياطية لاستعادته.</p><button type="button" onClick={removeAccount}>نعم، احذف السجل المحلي</button><button type="button" onClick={()=>setDeleting(false)}>إلغاء الحذف</button></div>}<details className="gp-import" open={!accounts.length&&loaded}><summary>استيراد سجل السحبات</summary><select aria-label="اللعبة" value={game} onChange={event=>setGame(event.target.value)}>{Object.entries(pityData.games).map(([key,value])=><option key={key} value={key}>{value.name}</option>)}</select><label>UID للملفات التي لا تتضمن الحساب<input value={uid} onChange={event=>setUid(event.target.value)} inputMode="numeric"/></label><label className="gp-file">استيراد JSON<input type="file" disabled={busy} accept="application/json,.json" onChange={event=>void importFile(event.target.files?.[0])}/></label><p>أو افتح سجل السحبات داخل اللعبة واستخرج الرابط وفق دليل اللعبة.</p><a href={pityImport.configs[game]?.guide} target="_blank" rel="noreferrer">طريقة استخراج رابط السجل</a><label>رابط سجل اللعبة<input type="url" value={url} autoComplete="off" onChange={event=>setUrl(event.target.value)}/></label><button type="button" disabled={busy||!url} onClick={()=>void importLink()}>{busy?'جاري الاستيراد…':'استيراد من الرابط'}</button>{busy&&<button type="button" onClick={()=>{request.current?.abort();request.current=null;importing.current=false;setBusy(false);setMessage('تم إلغاء الاستيراد.');}}>إلغاء</button>}</details><p role="status" className="gp-message">{message}</p>
    {account&&<><nav className="gp-pools">{Object.entries(pityData.games[activeGame].banners).map(([key,title])=><button type="button" key={key} aria-pressed={pool===key} onClick={()=>setPool(key)}>{title}</button>)}</nav><div className="gp-metrics">{[['إجمالي السحبات',stats.total],['عداد خمس نجوم',`${stats.pityKnown?'':'≥ '}${stats.pity}`],['خمس نجوم',stats.counts[5]],['متوسط الضمان',stats.average?.toFixed(1)||'—']].map(([label,value])=><article className="gp-metric" key={label}><small>{label}</small><strong>{value}</strong></article>)}</div><nav className="gp-tabs">{[['history','السجل'],['drops','خمس نجوم'],['months','الإحصائيات']].map(([key,label])=><button type="button" key={key} aria-pressed={tab===key} onClick={()=>setTab(key)}>{label}</button>)}</nav>{tab==='months'?<div className="gp-months">{stats.months.map(item=><p key={item.month}><bdi>{item.month}</bdi> · {item.count} سحبة</p>)}</div>:<div className="gp-history">{(tab==='drops'?stats.drops:[...list].reverse()).slice(0,limit).map(item=><WishRow key={item.id} wish={item} game={activeGame}/>)}{!list.length&&<p>لا توجد سجلات في هذا البانر.</p>}</div>}</>}
    {account&&tab!=='months'&&(tab==='drops'?stats.drops.length:list.length)>limit&&<button type="button" onClick={()=>setLimit(value=>value+100)}>عرض المزيد من السجل</button>}
    {account&&<PityCommunity key={account.key} account={account}/>}
  </section><HookSlot name="page:end" context={{page:{slug:'pity',title:'سجل السحبات'}}}/></>;
}
