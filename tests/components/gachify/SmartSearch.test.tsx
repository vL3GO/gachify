import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { SmartSearch } from '../../../app/components/gachify/SmartSearch';
const list=vi.hoisted(()=>vi.fn());
const context=vi.hoisted(()=>({store:{id:'search-test'},theme:{settings:{}}}));
beforeEach(()=>{HTMLDialogElement.prototype.showModal=function(){this.open=true;};HTMLDialogElement.prototype.close=function(){this.open=false;};});
vi.mock('@salla.sa/twilight-theme-engine/api/product',()=>({product:{list},parseNextPageToken:()=>({})}));
vi.mock('@salla.sa/twilight-theme-engine/providers',()=>({useTwilight:()=>context}));
vi.mock('@salla.sa/twilight-theme-engine/common',()=>({Link:({children,href,...props}:any)=><a href={href} {...props}>{children}</a>}));
afterEach(()=>{cleanup();vi.restoreAllMocks();list.mockReset();});
it('retains payment context and the original category link in search results',async()=>{
 list.mockResolvedValue({items:[{id:999,name:'60 | Genshin Impact',price:5,regular_price:10,is_available:true}],next:null});
 const view=render(<SmartSearch onClose={()=>{}}/>);
 fireEvent.change(view.getByRole('searchbox'),{target:{value:'genshin 60'}});
 await waitFor(()=>expect(view.getByRole('status').textContent).toBe('2 نتيجة'));
 expect(view.container.querySelector('[data-payment="tamara"] img[alt="تمارا"]')).not.toBeNull();
 expect(view.getByRole('link',{name:/كل باقات/}).getAttribute('href')).toContain('/-/c');
 expect(view.container.querySelector('del')?.textContent).toContain((10).toLocaleString('ar-SA'));
});
it('retries a failed catalog request without changing the query',async()=>{
 list.mockRejectedValueOnce(new Error('offline'));
 const view=render(<SmartSearch onClose={()=>{}}/>);
 fireEvent.change(view.getByRole('searchbox'),{target:{value:'hsr tamara'}});
 await waitFor(()=>expect(view.getByRole('button',{name:'إعادة المحاولة'})).toBeTruthy());
 list.mockResolvedValue({items:[{id:998,name:'Star Rail pack',price:5,is_available:true}],next:null});
 fireEvent.click(view.getByRole('button',{name:'إعادة المحاولة'}));
 await waitFor(()=>expect(view.getByRole('status').textContent).toBe('1 نتيجة'));
});
