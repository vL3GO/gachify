import {StrictMode} from 'react';
import {render,cleanup,act} from '@testing-library/react';
import {afterEach,expect,it,vi} from 'vitest';
import {renderToString} from 'react-dom/server';
import {StoreIntro} from '../../../app/components/gachify/StoreIntro';

afterEach(()=>{cleanup();vi.restoreAllMocks();vi.useRealTimers();});

it('keeps the opening animation in server HTML',()=>{
  expect(renderToString(<StoreIntro/>)).toContain('class="gf-store-intro"');
});

it('resumes the document timeline instead of restarting on a remount',()=>{
  vi.useFakeTimers();
  const clock=vi.spyOn(performance,'now').mockReturnValue(350);
  const first=render(<StrictMode><StoreIntro/></StrictMode>);
  expect(first.container.querySelector('.gf-store-intro')?.getAttribute('style')).toContain('-350ms');
  first.unmount();
  clock.mockReturnValue(1100);
  const second=render(<StoreIntro/>);
  expect(second.container.querySelector('.gf-store-intro')?.getAttribute('style')).toContain('-1100ms');
  act(()=>vi.advanceTimersByTime(400));
  expect(second.container.querySelector('.gf-store-intro')).toBeNull();
  second.unmount();
  clock.mockReturnValue(2200);
  expect(render(<StoreIntro/>).container.querySelector('.gf-store-intro')).toBeNull();
});

it('does not replay when hydration starts after the opening has finished',()=>{
  vi.spyOn(performance,'now').mockReturnValue(3000);
  const container=document.createElement('div');
  container.innerHTML=renderToString(<StoreIntro/>);
  document.body.append(container);
  render(<StoreIntro/>,{container,hydrate:true});
  expect(container.querySelector('.gf-store-intro')).toBeNull();
});
