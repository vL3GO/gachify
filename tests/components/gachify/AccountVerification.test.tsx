import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {act,cleanup,fireEvent,render,screen} from '@testing-library/react';
import {AccountVerification} from '../../../app/components/gachify/AccountVerification';
const api=vi.hoisted(()=>({verify:vi.fn()}));
vi.mock('../../../app/lib/gachify',async original=>({...await original<typeof import('../../../app/lib/gachify')>(),verifyAccount:api.verify}));
beforeEach(()=>{vi.useFakeTimers();api.verify.mockReset();});
afterEach(()=>{cleanup();vi.useRealTimers();});
const profile=()=>({game:'genshin',uid:'701389235',server:'Europe',username:'Player',verifiedAt:Date.now()});
it('automatically verifies a complete product account and expires the confirmation',async()=>{
  const onVerified=vi.fn();api.verify.mockImplementation(async()=>profile());
  const {rerender}=render(<AccountVerification automatic game="genshin" uid="701" server="Europe" onVerified={onVerified}/>);
  await act(async()=>vi.advanceTimersByTime(600));expect(api.verify).not.toHaveBeenCalled();
  rerender(<AccountVerification automatic game="genshin" uid="701389235" server="Europe" onVerified={onVerified}/>);
  await act(async()=>vi.advanceTimersByTime(500));expect(screen.getByText('✓ تم التحقق')).toBeTruthy();
  expect(screen.queryByRole('button')).toBeNull();
  await act(async()=>vi.advanceTimersByTime(60001));expect(onVerified).toHaveBeenLastCalledWith(null);
  expect(screen.queryByText('✓ تم التحقق')).toBeNull();
});
it('does not accept an earlier request after the account changes',async()=>{
  let finish!:(value:any)=>void;api.verify.mockImplementation(()=>new Promise(resolve=>{finish=resolve;}));
  const onVerified=vi.fn();const {rerender}=render(<AccountVerification automatic game="genshin" uid="701389235" server="Europe" onVerified={onVerified}/>);
  await act(async()=>vi.advanceTimersByTime(500));
  rerender(<AccountVerification automatic game="genshin" uid="701389236" server="Europe" onVerified={onVerified}/>);
  await act(async()=>finish(profile()));expect(screen.queryByText('✓ تم التحقق')).toBeNull();
  expect(onVerified).toHaveBeenLastCalledWith(null);
});
it('shows category continuation only after a successful manual check',async()=>{
  api.verify.mockImplementation(async()=>profile());const next=vi.fn();
  render(<AccountVerification category game="genshin" uid="701389235" server="Europe" onContinue={next}/>);
  expect(screen.queryByRole('button',{name:/متابعة الشراء/})).toBeNull();
  await act(async()=>fireEvent.click(screen.getByRole('button',{name:'تحقق من الحساب'})));
  fireEvent.click(screen.getByRole('button',{name:/متابعة الشراء/}));expect(next).toHaveBeenCalledOnce();
});
