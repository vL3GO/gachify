import { afterEach,expect,it,vi } from 'vitest';
import { cleanup,fireEvent,render,screen,waitFor } from '@testing-library/react';
import { GachifyPity } from '../../../app/components/gachify/Pity';

vi.mock('@salla.sa/twilight-theme-engine/hooks/HookSlot',()=>({
  HookSlot:({name,context}:{name:string;context:{page:{slug:string}}})=><span data-slot={name} data-page={context.page.slug}/> ,
}));

it('exposes app injection slots around both wish-history entry points',()=>{
  const {container}=render(<GachifyPity/>);
  expect(container.firstElementChild?.getAttribute('data-slot')).toBe('page:start');
  expect(container.lastElementChild?.getAttribute('data-slot')).toBe('page:end');
  expect(container.firstElementChild?.getAttribute('data-page')).toBe('pity');
});

const key='gachify:wishes:v1';
const record={id:'1001',name:'أداة تجربة',time:'2026-11-01 12:00:00',rank:3,banner:'301'};
const data={game:'genshin',uid:'123456789',list:[record]};
function file(value:unknown) {const result=new File([JSON.stringify(value)],'test-wishes.json',{type:'application/json'});Object.defineProperty(result,'text',{value:async()=>JSON.stringify(value)});return result;}
afterEach(()=>{cleanup();vi.restoreAllMocks();localStorage.clear();});

it('imports the original backup shape and opens a banner that contains its records',async()=>{
  const {container}=render(<GachifyPity/>);
  fireEvent.change(container.querySelector('input[type=file]')!,{target:{files:[file(data)]}});
  await waitFor(()=>expect(screen.getByText(/تمت إضافة 1 سحبة/)).toBeTruthy());
  expect(screen.getByText('أداة تجربة')).toBeTruthy();
  expect(JSON.parse(localStorage.getItem(key)!).accounts[0].list).toHaveLength(1);
});

it('keeps the existing record when storage rejects a new import',async()=>{
  const {container}=render(<GachifyPity/>);
  fireEvent.change(container.querySelector('input[type=file]')!,{target:{files:[file(data)]}});
  await waitFor(()=>expect(screen.getByText(/تمت إضافة 1 سحبة/)).toBeTruthy());
  const before=localStorage.getItem(key);
  vi.spyOn(Storage.prototype,'setItem').mockImplementationOnce(()=>{throw new Error('مساحة التخزين ممتلئة');});
  fireEvent.change(container.querySelector('input[type=file]')!,{target:{files:[file({...data,list:[{...record,id:'1002',name:'أداة أخرى'}]})]}});
  await waitFor(()=>expect(screen.getByText('مساحة التخزين ممتلئة')).toBeTruthy());
  expect(localStorage.getItem(key)).toBe(before);
  expect(screen.queryByText('أداة أخرى')).toBeNull();
});

it('keeps the guided import steps native and resets them when the game changes',()=>{
 render(<GachifyPity/>);
 fireEvent.click(screen.getByRole('button',{name:'التالي: استخراج الرابط ←'}));
 expect(screen.getByRole('button',{name:'نسخ أمر استخراج الرابط'})).toBeTruthy();
 fireEvent.click(screen.getByRole('button',{name:'Honkai: Star Rail',exact:true}));
 expect(screen.getByRole('heading',{name:'01افتح سجل اللعبة'})).toBeTruthy();
 fireEvent.click(screen.getByRole('button',{name:'3 · استورد السحبات'}));
 expect(screen.getByRole('button',{name:'استيراد من الرابط'}).hasAttribute('disabled')).toBe(true);
});

it('validates and saves a manually added account without fabricating wish history',()=>{
 render(<GachifyPity/>);
 fireEvent.click(screen.getByRole('button',{name:'+ إضافة حساب'}));
 expect(screen.getByText('أدخل UID صحيحًا من 9 أو 10 أرقام.')).toBeTruthy();
 expect(localStorage.getItem(key)).toBeNull();
 fireEvent.change(screen.getByLabelText('UID للملفات التي لا تتضمن الحساب'),{target:{value:'123456789'}});
 fireEvent.click(screen.getByRole('button',{name:'+ إضافة حساب'}));
 const account=JSON.parse(localStorage.getItem(key)!).accounts[0];
 expect(account.uid).toBe('123456789');expect(account.list).toEqual([]);
});

it('keeps game selection and saved-account data aligned without deleting other games',async()=>{
 const {container}=render(<GachifyPity/>);
 fireEvent.change(container.querySelector('input[type=file]')!,{target:{files:[file(data)]}});
 await waitFor(()=>expect(screen.getByText('أداة تجربة')).toBeTruthy());
 fireEvent.click(screen.getByRole('button',{name:'Honkai: Star Rail',exact:true}));
 expect(screen.queryByText('أداة تجربة')).toBeNull();
 expect(JSON.parse(localStorage.getItem(key)!).accounts).toHaveLength(1);
 fireEvent.click(screen.getByRole('button',{name:'Genshin Impact',exact:true}));
 expect(screen.getByText('أداة تجربة')).toBeTruthy();
});
