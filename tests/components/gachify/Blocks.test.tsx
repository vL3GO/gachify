import {afterEach,beforeEach,describe,it,expect,vi} from 'vitest';
import {cleanup,render,screen,fireEvent,waitFor} from '@testing-library/react';
import {PackagesBlock,QuickTopupBlock} from '../../../app/components/gachify/Blocks';
const api=vi.hoisted(()=>({list:vi.fn(),find:vi.fn()}));
vi.mock('@salla.sa/twilight-theme-engine/providers',()=>({useTwilight:()=>({theme:{settings:{}}})}));
vi.mock('@salla.sa/twilight-theme-engine/api/product',()=>({product:api,parseNextPageToken:()=>({})}));
vi.mock('@salla.sa/twilight-theme-engine/common',()=>({Link:({href,children,...props}:any)=><a href={href} {...props}>{children}</a>,CurrencySymbol:()=> <span>SAR</span>}));
beforeEach(()=>{api.list.mockReset().mockResolvedValue({items:[],next:null});Element.prototype.scrollTo=vi.fn();});
afterEach(cleanup);
const games=[{game:'hsr',category:[{value:78}],products:[{value:91},{id:92}]}];
describe('merchant owned home blocks',()=>{
 it('loads only the explicitly chosen packages and starts with the configured game',async()=>{render(<PackagesBlock data={{games,title:'باقات مختارة'}}/>);await waitFor(()=>expect(api.list).toHaveBeenCalledWith(expect.objectContaining({source:'selected',sourceValue:[91,92]})));expect(screen.getByRole('button',{name:/Honkai: Star Rail/}).getAttribute('aria-pressed')).toBe('true');expect(screen.getByText('باقات مختارة')).toBeTruthy();});
 it('loads a category when no individual products are selected',async()=>{render(<PackagesBlock data={{games:[{game:'genshin',category:[{id:78}]}]}}/>);await waitFor(()=>expect(api.list).toHaveBeenCalledWith(expect.objectContaining({source:'categories',sourceValue:[78]})));});
 it('keeps quick top-up within the configured games and products',async()=>{render(<QuickTopupBlock data={{games,title:'شحن مخصص'}}/>);expect(screen.queryByRole('button',{name:'Genshin Impact'})).toBeNull();fireEvent.click(screen.getByRole('button',{name:'Honkai: Star Rail'}));fireEvent.click(screen.getByRole('button',{name:'عادي',exact:true}));await waitFor(()=>expect(api.list).toHaveBeenCalledWith(expect.objectContaining({source:'selected',sourceValue:[91,92]})));});
});
