import { useEffect, useRef, useState } from 'react';
import { pityLooks, type WishAccount } from '../../lib/gachifyPity';
import { gachifyApi } from '../../lib/gachifyApi';

const TOKENS='gachify:community-tokens:v1';
type Entry={alias:string;average:number;best:number|null;worst:number|null;intervals:number};
async function request(body:object,signal:AbortSignal) {
  const response=await fetch(gachifyApi('community.php'),{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',body:JSON.stringify(body),signal});
  const result=await response.json();
  if(!response.ok||result.success!==true)throw new Error(result.message||'تعذر تحديث لوحة الحظ.');
  return result;
}
export function PityCommunity({account}:{account:WishAccount}) {
  const [open,setOpen]=useState(false),[entries,setEntries]=useState<Entry[]>([]),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[alias,setAlias]=useState(''),[agree,setAgree]=useState(false);
  const active=useRef<AbortController|null>(null);
  useEffect(()=>()=>active.current?.abort(),[]);
  const now=new Date(),month=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;
  const start=new Date(now.getFullYear(),now.getMonth()-5,1),first=`${start.getFullYear()}-${String(start.getMonth()+1).padStart(2,'0')}`;
  const key=`${account.game}:rolling6:${month}`;
  const records=account.list.filter(item=>pityLooks.isLimited(account.game,item.banner)&&item.time.slice(0,7)>=first&&item.time.slice(0,7)<=month);
  const eligible=records.length>=100&&records.filter(item=>item.rank===5).length>=3;
  async function action(kind:'list'|'publish'|'delete') {
    if(busy)return;
    if(kind==='publish'&&(!agree||alias.trim().length<2||!eligible)){setMessage('يلزم اسم مستعار وموافقة، و100 سحبة و3 نتائج خمس نجوم على الأقل.');return;}
    setBusy(true);setMessage('جاري تحديث لوحة الحظ…');
    const controller=new AbortController();active.current=controller;
    const timer=setTimeout(()=>controller.abort(),15000);
    try {
      const payload:Record<string,unknown>={action:kind,game:account.game,banner:'rolling6',month};
      let tokens:Record<string,string>={};
      if(kind!=='list') {
        tokens=JSON.parse(localStorage.getItem(TOKENS)||'{}');
        if(kind==='delete'&&!tokens[key])throw new Error('لا توجد مشاركة محفوظة على هذا الجهاز لهذه الفترة.');
        const token=tokens[key]||Array.from(crypto.getRandomValues(new Uint8Array(32)),value=>value.toString(16).padStart(2,'0')).join('');
        if(kind==='publish') {
          localStorage.setItem(TOKENS,JSON.stringify({...tokens,[key]:token}));
          payload.alias=alias.trim();payload.records=records.map(({id,rank,time,banner})=>({id,rank,time,banner}));
        }
        payload.token=token;
      }
      const result=await request(payload,controller.signal);
      if(kind==='delete'){delete tokens[key];localStorage.setItem(TOKENS,JSON.stringify(tokens));}
      const board=kind==='list'?result:await request({action:'list',game:account.game,banner:'rolling6',month},controller.signal);
      if(!controller.signal.aborted){setEntries(Array.isArray(board.entries)?board.entries:[]);setMessage(kind==='publish'?'تم تحديث مشاركتك. لم يتم نشر UID أو رابط السجل.':kind==='delete'?'تم إلغاء مشاركتك.':board.entries?.length?'الترتيب حسب أقل متوسط بين نتائج خمس نجوم.':'لا توجد مشاركات مؤهلة بعد.');}
    }catch(error){if(!controller.signal.aborted)setMessage(error instanceof Error?error.message:'تعذر تحديث لوحة الحظ.');else setMessage('انتهت مهلة الاتصال. حاول مجددًا.');}
    finally{clearTimeout(timer);setBusy(false);}
  }
  return <section className="gp-community"><button type="button" aria-expanded={open} onClick={()=>{setOpen(!open);if(!open)void action('list');}}>✦ لوحة الحظ — الأكثر حظًا</button>{open&&<><h2>الأكثر حظًا</h2><p>مشاركة اختيارية · سجلات مستوردة غير موثقة · بانرات الشخصيات المحدودة خلال آخر 6 شهور.</p><p><bdi>{first} — {month}</bdi> · {records.length} سحبة · {records.filter(item=>item.rank===5).length} نتائج خمس نجوم.</p><div className="gp-board-table"><table><thead><tr>{['الترتيب','الاسم','المتوسط','الأقل','الأكثر','الفترات'].map(title=><th key={title}>{title}</th>)}</tr></thead><tbody>{entries.map((entry,index)=><tr key={`${entry.alias}:${index}`}><td>{index+1}</td><td>{entry.alias}</td><td>{Number(entry.average).toFixed(1)}</td><td>{entry.best??'—'}</td><td>{entry.worst??'—'}</td><td>{entry.intervals??'—'}</td></tr>)}</tbody></table></div><form onSubmit={event=>{event.preventDefault();void action('publish');}}><input aria-label="اسم مستعار للوحة الحظ" placeholder="اسم مستعار" minLength={2} maxLength={32} required value={alias} onChange={event=>setAlias(event.target.value)}/><label><input type="checkbox" required checked={agree} onChange={event=>setAgree(event.target.checked)}/> أوافق على نشر اسمي المستعار وإحصائيات الحظ فقط</label><button type="submit" disabled={busy||!eligible}>مشاركة / تحديث نتيجتي</button><button type="button" disabled={busy} onClick={()=>void action('delete')}>إلغاء مشاركتي</button><button type="button" disabled={busy} onClick={()=>void action('list')}>تحديث</button></form><p role="status">{message}</p></>}</section>;
}
