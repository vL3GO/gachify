import { useCallback, useEffect, useRef, useState } from 'react';
import { useUser } from '@salla.sa/twilight-theme-engine/hooks/useUser';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import type { GameKey } from '../lib/gachify';

export interface SavedGameAccount {game:GameKey;uid:string;server:string;name:string;}
export function useGameAccounts(game:GameKey) {
  const {isLoggedIn}=useUser();const {store}=useTwilight();
  const [accounts,setAccounts]=useState<SavedGameAccount[]>([]),[message,setMessage]=useState('');
  const [identity,setIdentity]=useState('');
  const [pending,setPending]=useState(false);
  const mutation=useRef<AbortController|null>(null);
  useEffect(()=>{let active=true;Promise.resolve(window.salla?.onReady?.()).then(()=>{if(active)setIdentity(isLoggedIn?String(window.salla?.config?.get('user.id')||''):'');});return()=>{active=false;};},[isLoggedIn]);
  const storeId=(()=>{try{return new URL(store.url).hostname.toLowerCase().replace(/^www\./,'');}catch{return '';}})();
  const valid=useCallback((value:unknown):SavedGameAccount[]=>Array.isArray(value)?value.filter((item):item is SavedGameAccount=>!!item&&item.game===game&&typeof item.uid==='string'&&(game==='marvel'?/^\d{1,20}$/:/^\d{9,10}$/).test(item.uid)&&typeof item.server==='string'&&item.server.length<=80).slice(0,20):[],[game]);
  const localKey=()=>`gachify:saved-game-accounts:v1:guest:${location.hostname.toLowerCase().replace(/^www\./,'')}`;
  const remote=useCallback(async(action:string,record?:SavedGameAccount,signal?:AbortSignal)=>{
    if(!isLoggedIn||!identity||!storeId)throw new Error('تعذر تحديد الحساب المسجل.');
    const response=await fetch('https://api.gachify.sa/validate-uid.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,store_id:storeId,customer_id:identity,...record}),signal:signal?AbortSignal.any([signal,AbortSignal.timeout(15000)]):AbortSignal.timeout(15000)});
    const data=await response.json();if(!response.ok||data.success!==true)throw new Error(data.message||'تعذر تحديث الحسابات المحفوظة.');return data.accounts;
  },[identity,storeId,isLoggedIn]);
  useEffect(()=>{
    mutation.current?.abort();mutation.current=null;setPending(false);
    const controller=new AbortController();setAccounts([]);setMessage('');
    if((isLoggedIn&&!identity)||(!isLoggedIn&&identity))return()=>controller.abort();
    void (async()=>{try{const rows=identity?await remote('accounts_list',undefined,controller.signal):JSON.parse(localStorage.getItem(localKey())||'[]');if(!controller.signal.aborted)setAccounts(valid(rows));}catch{if(!controller.signal.aborted)setMessage('تعذر تحميل الحسابات المحفوظة.');}})();return()=>{controller.abort();mutation.current?.abort();mutation.current=null;};
  },[game,identity,isLoggedIn,remote,valid]);
  async function change(action:'account_save'|'account_delete',record:SavedGameAccount) {
    if(mutation.current)return;
    const controller=new AbortController();mutation.current=controller;setPending(true);
    try{
      if(!valid([record]).length)throw new Error('تحقق من بيانات الحساب أولًا.');
      if(identity){const rows=await remote(action,record,controller.signal);if(controller.signal.aborted)return;setAccounts(valid(rows));}
      else{
        if(isLoggedIn)throw new Error('انتظر اكتمال تسجيل الدخول.');
        const stored=JSON.parse(localStorage.getItem(localKey())||'[]');
        const all=Array.isArray(stored)?stored:[];
        const remaining=all.filter(item=>item?.game!==record.game||item?.uid!==record.uid);
        const next=action==='account_save'?[record,...remaining].slice(0,20):remaining;
        localStorage.setItem(localKey(),JSON.stringify(next));setAccounts(valid(next));
      }
      setMessage(action==='account_save'?'تم حفظ الحساب ✓':'تم حذف الحساب المحفوظ.');
    }catch(error){if(!controller.signal.aborted)setMessage(error instanceof Error?error.message:'تعذر تحديث الحساب.');}
    finally{if(mutation.current===controller){mutation.current=null;setPending(false);}}
  }
  return {accounts,message,pending,save:(record:SavedGameAccount)=>change('account_save',record),remove:(record:SavedGameAccount)=>change('account_delete',record)};
}
