import { useEffect, useState } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useUser } from '@salla.sa/twilight-theme-engine/hooks/useUser';
import { eligibleOrder, orderSummary, type RecentOrder as Order } from '../../lib/gachifyOrder';

export function RecentOrder() {
  const {isLoggedIn}=useUser();const [current,setCurrent]=useState<{order:Order;updated:number}|null>(null);
  useEffect(()=>{
    setCurrent(null);if(!isLoggedIn)return;
    let disposed=false,fetching=false;
    async function refresh() {
      if(disposed||fetching||document.hidden)return;
      const sdk=window.salla;
      const identity=String(sdk?.config?.get('user.id')||'');
      const api=(sdk as unknown as {order?:{api?:{fetch:(params:object)=>Promise<{success?:boolean;data?:Order[]}>}}})?.order?.api;
      if(!identity||sdk?.config?.get('user.type')==='guest'||!api?.fetch)return;
      fetching=true;let timeout:ReturnType<typeof setTimeout>|undefined;
      try {
        const result=await Promise.race([api.fetch({per_page:5,page:1,types:['']}),new Promise<never>((_,reject)=>{timeout=setTimeout(()=>reject(new Error('timeout')),15000);})]);
        if(disposed||String(sdk?.config?.get('user.id')||'')!==identity||sdk?.config?.get('user.type')==='guest')return;
        if(result.success===false||!Array.isArray(result.data))return;
        const eligible=result.data.filter(item=>eligibleOrder(item,localStorage));
        const order=eligible.find(item=>!orderSummary(item)?.done)||eligible[0];
        setCurrent(order?{order,updated:Date.now()}:null);
      }catch{if(!disposed)setCurrent(null);}finally{clearTimeout(timeout);fetching=false;}
    }
    void Promise.resolve(window.salla?.onReady?.()).then(refresh);
    const timer=setInterval(()=>void refresh(),60000),onVisible=()=>void refresh();document.addEventListener('visibilitychange',onVisible);
    return()=>{disposed=true;clearInterval(timer);document.removeEventListener('visibilitychange',onVisible);};
  },[isLoggedIn]);
  const data=current&&orderSummary(current.order);
  if(!data||!current)return null;
  return <section className="gf-order-banner" id="gf-order-banner" dir="rtl"><strong>طلبك #{data.id}</strong><p>{data.label}</p><div className="gf-order-steps">{[{text:data.paid?'تم الدفع':data.pending?'بانتظار الدفع':'حالة الدفع حسب تفاصيل الطلب',done:data.paid},{text:'جاري التنفيذ',done:data.done},{text:'اكتمل الشحن',done:data.done}].map(step=><span className={`gf-order-step ${step.done?'is-done':''}`} key={step.text}>{step.done?'✓ ':''}{step.text}</span>)}</div><Link className="gf-button" href={`/account/orders/${encodeURIComponent(String(current.order.id||data.id))}`}>تفاصيل الطلب</Link><small>آخر تحديث: {new Date(current.updated).toLocaleTimeString('ar-SA',{hour:'2-digit',minute:'2-digit'})}</small></section>;
}
