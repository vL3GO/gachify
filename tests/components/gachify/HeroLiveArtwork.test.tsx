import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {Hero} from '../../../app/components/gachify/Hero';
const calendarMock=vi.hoisted(()=>vi.fn());
vi.mock('@salla.sa/twilight-theme-engine/common',()=>({Link:({children,href,...props}:any)=><a href={href} {...props}>{children}</a>}));
vi.mock('../../../app/lib/gachifyCalendar',()=>({SERVERS:[{id:'eu',name:'أوروبا'}],calendar:calendarMock,bannerArtwork:async(_:unknown,rows:unknown)=>rows}));
afterEach(()=>{cleanup();vi.clearAllMocks();});
it('never carries the previous game artwork into the next banner or shows the old static fallback',async()=>{
  const now=Date.now();
  calendarMock.mockImplementation((game:string)=>game==='genshin'?Promise.resolve([{id:1,name:'Current Genshin',image:'https://example.com/current.webp',times:{eu:{start:now-3600000,end:now+3600000}}}]):new Promise(()=>{}));
  const {container}=render(<Hero/>);
  fireEvent.click(screen.getByRole('button',{name:'بانر جينشن إمباكت',exact:true}));
  expect(await screen.findByAltText('Current Genshin')).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:'بانر هونكاي: ستار ريل',exact:true}));
  expect(screen.queryByAltText('Current Genshin')).toBeNull();
  expect(container.querySelector('.gf-home-official-art')).toBeNull();
  expect(container.innerHTML).not.toContain('current-modest-v3');
});
