import {afterEach,describe,it,expect,vi} from 'vitest';
import {cleanup,render,screen,waitFor} from '@testing-library/react';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import {EditableHome} from '../../../app/components/gachify/EditableHome';
const fetchBlocks=vi.hoisted(()=>vi.fn());
vi.mock('@salla.sa/twilight-theme-engine/api/home',()=>({home:{queries:{components:()=>({queryKey:['home','components'],queryFn:fetchBlocks})}}}));
vi.mock('@salla.sa/twilight-theme-engine/routes/home',()=>({Home:{Component:({components}:any)=><div>{components.map((block:any)=>block.path).join(',')}</div>}}));
afterEach(()=>{cleanup();fetchBlocks.mockReset();});
function mount(components:any[]){const client=new QueryClient({defaultOptions:{queries:{retry:false}}});client.setQueryData(['home','components'],components);render(<QueryClientProvider client={client}><EditableHome components={components}/></QueryClientProvider>);}
describe('merchant draft home layout',()=>{
  it('recovers the saved draft when the initial response has no blocks',async()=>{fetchBlocks.mockResolvedValue([{path:'home.gachify-quick-topup'}]);mount([]);await waitFor(()=>expect(screen.getByText('gachify-quick-topup')).toBeTruthy());expect(fetchBlocks).toHaveBeenCalledTimes(1);});
  it('keeps a populated server layout without an extra request',()=>{mount([{path:'gachify-hero'}]);expect(screen.getByText('gachify-hero')).toBeTruthy();expect(fetchBlocks).not.toHaveBeenCalled();});
});
