import { useState } from 'react';
import { guarantee, pityLooks, type WishAccount, type WishStats } from '../../lib/gachifyPity';

export function PityGoal({account,pool,stats,onSave}:{account:WishAccount;pool:string;stats:WishStats;onSave:(account:WishAccount)=>void}) {
  const manual=account.manual[pool];
  const [pity,setPity]=useState(String(manual?.pity??stats.pity));
  const [state,setState]=useState(manual?.guaranteeSource==='manual'?manual.guarantee:'unknown');
  const [balance,setBalance]=useState('');
  const cap=account.game==='wuwa'?80:90;
  const count=manual?.pity??stats.pity;
  const known=(!!manual||stats.pityKnown)&&count>=0&&count<cap;
  const remaining=known?cap-count:null;
  if(!pityLooks.isLimited(account.game,pool))return null;
  const currency:Record<string,string>={genshin:'بريموجيم',hsr:'ستيلار جيد',zzz:'بوليكروم',wuwa:'أسترايت'};
  return <section className="gp-goal"><h2>هدفك القادم</h2><p>{guarantee.text(guarantee.resolve(account,pool))}</p><p>{remaining===null?'السجل غير مكتمل؛ أدخل عدادك الحالي لتقدير المتبقي.':`المتبقي إلى الحد الأقصى لخمس نجوم: ${remaining} سحبة`}</p>
    <label>رصيدك الحالي من {currency[account.game]}<input type="number" min="0" step="1" value={balance} onChange={event=>setBalance(event.target.value)}/></label>
    {remaining!==null&&<p>تحتاج حتى {Math.max(0,remaining*160-Math.max(0,Number(balance)||0)).toLocaleString('ar-SA')} {currency[account.game]}. هذا تقدير للحد الأقصى، وقد تحصل عليها قبل ذلك.</p>}
    <details><summary>تعديل العداد والضمان يدويًا</summary><form onSubmit={event=>{event.preventDefault();const value=Number(pity);if(!Number.isInteger(value)||value<0||value>9999)return;onSave({...account,manual:{...account.manual,[pool]:{pity:value,guarantee:state,guaranteeSource:state==='unknown'?'auto':'manual'}}});}}>
      <label>العداد الحالي<input type="number" min="0" max="9999" step="1" required value={pity} onChange={event=>setPity(event.target.value)}/></label><label>حالة الضمان<select value={state} onChange={event=>setState(event.target.value)}><option value="unknown">تلقائي من السجل</option><option value="yes">مضمون</option><option value="no">غير مضمون</option></select></label><button type="submit">حفظ العداد</button><button type="button" disabled={!manual} onClick={()=>{const next={...account.manual};delete next[pool];onSave({...account,manual:next});}}>العودة إلى السجل</button>
    </form></details></section>;
}
