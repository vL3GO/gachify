import { afterEach, describe, expect, it, vi } from 'vitest';
import { accountFields, responsePrice, verifyAccount, verificationMatches, region } from '../../app/lib/gachify';
import { regionalTimes } from '../../app/lib/gachifyCalendar';
import { pityData } from '../../app/lib/gachifyPity';
import { eligibleOrder,orderSummary } from '../../app/lib/gachifyOrder';

afterEach(()=>vi.unstubAllGlobals());
describe('recent order visibility',()=>{
 it('never infers payment from missing totals or shows cancelled orders',()=>{
  expect(orderSummary({status:{slug:'processing'},total:10})?.paid).toBe(false);
  expect(orderSummary({status:{slug:'processing'},total:10,paid_amount:0})?.paid).toBe(false);
  expect(orderSummary({status:{slug:'processing'},total:10,paid_amount:10})?.paid).toBe(true);
  expect(orderSummary({status:{slug:'refunded'}})).toBeNull();
 });
 it('shows completion only for an observed active order and expires after an hour',()=>{
  const data=new Map<string,string>(),storage={getItem:(key:string)=>data.get(key)||null,setItem:(key:string,value:string)=>{data.set(key,value);}};
  const now=Date.UTC(2026,10,15,12),order={id:1,status:{slug:'processing'},created_at:now-60000};
  expect(eligibleOrder({...order,status:{slug:'completed'}},storage,now)).toBe(false);
  expect(eligibleOrder(order,storage,now)).toBe(true);
  expect(eligibleOrder({...order,status:{slug:'completed'}},storage,now)).toBe(true);
  expect(eligibleOrder({...order,status:{slug:'completed'}},storage,now+3600001)).toBe(false);
  expect(eligibleOrder({...order,created_at:now-86400001},storage,now)).toBe(false);
 });
});
describe('Gachify account and checkout boundaries',()=>{
 it('rejects an unpriced or failed quote while accepting zero and both SDK formats',()=>{
  expect(responsePrice({price:0})).toBe(0);
  expect(responsePrice({success:true,data:{price:'49.50'}})).toBe(49.5);
  for(const value of [null,{}, {price:null},{price:''},{price:false},{price:true},{price:[]},{price:-1},{price:'oops'},{success:false,data:{price:49}}])expect(()=>responsePrice(value)).toThrow();
 });
 it('does not trust a profile belonging to another UID or region',async()=>{
  vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:true,json:async()=>({success:true,game:'genshin',uid:'123456789',server:'Asia',username:'Player'})}));
  await expect(verifyAccount('genshin','123456789','Europe',new AbortController().signal)).rejects.toThrow('لا تطابق');
  await expect(verifyAccount('genshin','987654321','Asia',new AbortController().signal)).rejects.toThrow('لا تطابق');
 });
 it('recognizes radio server options through their metadata',()=>{
  const form=document.createElement('form');
  form.innerHTML='<input name="options[1]" value="123456789"><input type="radio" id="eu" name="options[2]" value="99" checked><label for="eu">Europe</label>';
  expect(accountFields(form,[{id:1,name:'UID'},{id:2,name:'السيرفر'}])).toEqual({uid:'123456789',server:'Europe'});
  expect(region('TW / HK / MO')).toBe('tw');
  form.innerHTML='<input name="options[1]" value="123456789"><select name="options[2]"><option value="">اختر السيرفر</option></select>';
  expect(accountFields(form,[{id:1,name:'UID'},{id:2,name:'السيرفر'}]).server).toBe('');
 });
 it('expires verification and binds it to the exact account and game',()=>{
  const profile={game:'genshin',uid:'123456789',server:'Europe',username:'Player',verifiedAt:1000};
  const fields={uid:profile.uid,server:'Europe'};
  expect(verificationMatches(profile,'genshin',fields,60000)).toBe(true);
  expect(verificationMatches(profile,'genshin',fields,62000)).toBe(false);
  expect(verificationMatches(profile,'hsr',fields,2000)).toBe(false);
  expect(verificationMatches(profile,'genshin',{...fields,uid:'987654321'},2000)).toBe(false);
 });
 it('retains regional reset timing without shifting simultaneous starts',()=>{
  const start=Date.UTC(2026,10,1,4,0),end=Date.UTC(2026,10,15,6,59);
  const times=regionalTimes(start,end,8,['14:59']);
  expect(times.eu.start-start).toBe(7*3600000);
  expect(times.america.end-end).toBe(13*3600000);
  expect(regionalTimes(start+60000,end,8,['14:59']).eu.start).toBe(start+60000);
 });
});
describe('preserved wish history',()=>{
 const record={id:'9999999999999999999',name:'Character',time:'2026-11-01 12:00:00',rank:5,banner:'301'};
 it('merges duplicate records without altering the existing account on conflict',()=>{
  const original=pityData.parse({game:'genshin',uid:'123456789',list:[record]});
  expect(pityData.merge(original,original).duplicates).toBe(1);
  const conflict=pityData.parse({game:'genshin',uid:'123456789',list:[{...record,rank:4}]});
  expect(()=>pityData.merge(original,conflict)).toThrow();
  expect(original[0].list[0].rank).toBe(5);
 });
 it('rejects imprecise numeric wish identifiers',()=>{
  expect(()=>pityData.parse({game:'genshin',uid:'123456789',list:[{...record,id:9999999999999999999}]})).toThrow('دقتها');
 });
});
