export interface RecentOrder {id?:number|string;reference_id?:number|string;status?:{slug?:string;name?:string};is_complete?:boolean;is_pending_payment?:boolean;paid_amount?:unknown;total?:unknown;created_at?:unknown;completed_at?:unknown;delivered_at?:unknown;}
function stamp(value:unknown):number {
  if(value&&typeof value==='object')value=(value as {date?:unknown}).date;
  return typeof value==='number'?(value<1e12?value*1000:value):typeof value==='string'?Date.parse(value.replace(' ','T')):NaN;
}
export function orderSummary(order:RecentOrder) {
  const slug=order.status?.slug;
  if(!slug||['canceled','cancelled','refunded'].includes(slug))return null;
  const total=Number(order.total),paid=Number(order.paid_amount);
  return {id:String(order.reference_id||order.id||''),label:order.status?.name||'',done:order.is_complete===true||['completed','delivered'].includes(slug),paid:order.paid_amount!=null&&order.total!=null&&Number.isFinite(paid)&&Number.isFinite(total)&&total>0&&paid>=total,pending:order.is_pending_payment===true};
}
export function eligibleOrder(order:RecentOrder,storage:Pick<Storage,'getItem'|'setItem'>,now=Date.now()) {
  const summary=orderSummary(order),created=stamp(order.created_at);
  if(!summary?.id||!Number.isFinite(created)||now-created>=86400000||created>now+60000)return false;
  const key=`gachify:order-window:${summary.id}`;
  let seen:{active?:boolean;completed?:number}={};
  try{seen=JSON.parse(storage.getItem(key)||'{}')||{};}catch{}
  if(!summary.done){try{storage.setItem(key,JSON.stringify({active:true,expires:created+86400000}));}catch{}return true;}
  let completed=stamp(order.completed_at||order.delivered_at);
  if(!Number.isFinite(completed))completed=seen.completed??(seen.active?now:NaN);
  if(!Number.isFinite(completed)||completed>now+60000)return false;
  try{storage.setItem(key,JSON.stringify({completed,expires:created+86400000}));}catch{}
  return now-completed<3600000;
}
