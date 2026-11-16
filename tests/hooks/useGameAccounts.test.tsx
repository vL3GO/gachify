import { afterEach,expect,it,vi } from 'vitest';
import { act,cleanup,renderHook,waitFor } from '@testing-library/react';
import { useGameAccounts } from '../../app/hooks/useGameAccounts';

const auth=vi.hoisted(()=>({isLoggedIn:false}));
vi.mock('@salla.sa/twilight-theme-engine/hooks/useUser',()=>({useUser:()=>auth}));
vi.mock('@salla.sa/twilight-theme-engine/providers',()=>({useTwilight:()=>({store:{url:'https://gachify.sa'}})}));
const key=`gachify:saved-game-accounts:v1:guest:${location.hostname}`;
const account={game:'genshin' as const,uid:'123456789',server:'Europe',name:'Test'};
afterEach(()=>{cleanup();vi.restoreAllMocks();vi.unstubAllGlobals();localStorage.clear();auth.isLoggedIn=false;delete (window as unknown as {salla?:unknown}).salla;});

it('deletes only the selected game account and retains other games with the same UID',async()=>{
  const other={...account,game:'hsr'},second={...account,uid:'987654321'};
  localStorage.setItem(key,JSON.stringify([account,other,second]));
  const {result}=renderHook(()=>useGameAccounts('genshin'));
  await waitFor(()=>expect(result.current.accounts).toHaveLength(2));
  await act(()=>result.current.remove(account));
  expect(JSON.parse(localStorage.getItem(key)!)).toEqual([other,second]);
  expect(result.current.accounts).toEqual([second]);
});

it('retains the account and reports failure if local storage rejects deletion',async()=>{
  localStorage.setItem(key,JSON.stringify([account]));
  const {result}=renderHook(()=>useGameAccounts('genshin'));
  await waitFor(()=>expect(result.current.accounts).toHaveLength(1));
  vi.spyOn(Storage.prototype,'setItem').mockImplementationOnce(()=>{throw new Error('فشل التخزين');});
  await act(()=>result.current.remove(account));
  expect(result.current.accounts).toEqual([account]);
  expect(JSON.parse(localStorage.getItem(key)!)).toEqual([account]);
  expect(result.current.message).toBe('فشل التخزين');
});

it('discards a saved-account response after the customer signs out',async()=>{
  auth.isLoggedIn=true;
  Object.assign(window,{salla:{onReady:async()=>{},config:{get:()=> 'customer-1'}}});
  let resolveSave!:(value:unknown)=>void;
  const saveReply=new Promise(resolve=>{resolveSave=resolve;});
  const fetchMock=vi.fn().mockResolvedValueOnce({ok:true,json:async()=>({success:true,accounts:[]})}).mockImplementationOnce(()=>saveReply);
  vi.stubGlobal('fetch',fetchMock);
  const {result,rerender}=renderHook(()=>useGameAccounts('genshin'));
  await waitFor(()=>expect(fetchMock).toHaveBeenCalledTimes(1));
  let pending!:Promise<void>;
  act(()=>{pending=result.current.save(account);});
  await waitFor(()=>expect(fetchMock).toHaveBeenCalledTimes(2));
  auth.isLoggedIn=false;rerender();
  await act(async()=>{resolveSave({ok:true,json:async()=>({success:true,accounts:[account]})});await pending;});
  await waitFor(()=>expect(result.current.pending).toBe(false));
  expect(result.current.accounts).toEqual([]);
});
