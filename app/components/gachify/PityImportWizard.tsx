import {useRef,useState} from 'react';
import {pityData,pityImport} from '../../lib/gachifyPity';

type Props={game:string;onGame:(game:string)=>void;url:string;onUrl:(url:string)=>void;uid:string;onUid:(uid:string)=>void;busy:boolean;onImport:()=>void;onFile:(file:File|undefined)=>void;onCancel:()=>void};
export function PityImportWizard({game,onGame,url,onUrl,uid,onUid,busy,onImport,onFile,onCancel}:Props){
 const [step,setStep]=useState(0),[copied,setCopied]=useState(false);
 const file=useRef<HTMLInputElement>(null);
 const config=pityImport.configs[game];
 return <>
  <div className="gp-games" role="group" aria-label="اختر اللعبة">{Object.entries(pityData.games).map(([key,value])=><button type="button" key={key} disabled={busy} aria-pressed={game===key} onClick={()=>{onGame(key);setStep(0);setCopied(false);}}>{value.name}</button>)}</div>
  <section className="gp-wizard" aria-label="استيراد السحبات">
   <header className="gp-wizard-head"><div><span>استيراد السحبات</span><h2>كيف أبدأ؟</h2><p>{pityData.games[game].ar} · النسخة العالمية</p></div><a href={config?.guide} target="_blank" rel="noreferrer">دليل {config?.source||pityData.games[game].name} ↗</a></header>
   <div className="gp-import-steps" role="group" aria-label="خطوات الاستيراد">{['افتح السجل','انسخ الرابط','استورد السحبات'].map((label,index)=><button key={label} type="button" aria-pressed={step===index} onClick={()=>setStep(index)}>{index+1} · {label}</button>)}</div>
   <div className="gp-import-stage">
    <h3><b>{String(step+1).padStart(2,'0')}</b>{['افتح سجل اللعبة','استخرج رابط السجل','استورد سحباتك'][step]}</h3>
    {step===0?<><p>ادخل على الحساب المطلوب وافتح Wish History وانتظر اكتمال تحميل السحبات. إذا بدّلت حسابك، افتح السجل من جديد.</p><span className="gp-device">كمبيوتر ويندوز</span><small>من قائمة Start ابحث عن Windows PowerShell وافتحه بشكل عادي. الخطوة التالية تعرض أداة استخراج رابط Wish History.</small><button type="button" className="gp-next" onClick={()=>setStep(1)}>التالي: استخراج الرابط ←</button></>:
     step===1?<><p>استخدم أداة استخراج الرابط المعتمدة للعبة وفق الدليل، ثم انسخ رابط سجل السحبات كاملًا. لا تحتاج مشاركة كلمة مرورك.</p><pre dir="ltr"><code>{pityImport.command(game)}</code></pre><div className="gp-wizard-actions"><button type="button" onClick={()=>void navigator.clipboard.writeText(pityImport.command(game)).then(()=>setCopied(true)).catch(()=>setCopied(false))}>{copied?'تم نسخ الأمر':'نسخ أمر استخراج الرابط'}</button><button type="button" className="gp-next" onClick={()=>setStep(2)}>التالي: استيراد السحبات ←</button></div></>:
     <><label>رابط سجل اللعبة<input type="url" value={url} autoComplete="off" onChange={event=>onUrl(event.target.value)} placeholder="الصق رابط سجل السحبات هنا"/></label><button type="button" className="gp-next" disabled={busy||!url.trim()} onClick={onImport}>{busy?'جاري الاستيراد…':'استيراد من الرابط'}</button>{busy&&<button type="button" onClick={onCancel}>إلغاء</button>}</>}
   </div>
   <footer className="gp-file-row"><button type="button" disabled={busy} onClick={()=>file.current?.click()}>عندي ملف JSON — استيراد ملف</button><small>UIGF / SRGF أو نسخة Gachify</small></footer>
   <input ref={file} type="file" className="sr-only" aria-label="استيراد JSON" disabled={busy} accept="application/json,.json" onChange={event=>{onFile(event.target.files?.[0]);event.currentTarget.value='';}}/>
  </section>
  <label className="gp-import-uid">UID للملفات التي لا تتضمن الحساب<input value={uid} onChange={event=>onUid(event.target.value)} inputMode="numeric"/></label>
 </>;
}
