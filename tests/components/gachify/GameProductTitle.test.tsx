import {afterEach,expect,it,vi} from 'vitest';
import {act,cleanup,render,screen} from '@testing-library/react';
import {GameProductTitle} from '../../../app/components/gachify/GameProductTitle';
afterEach(()=>{cleanup();vi.restoreAllMocks();vi.unstubAllGlobals();});
it('fits a long title and restores its maximum when the viewport grows',()=>{
  let resize!:()=>void,width=400;
  vi.stubGlobal('ResizeObserver',class{constructor(fn:()=>void){resize=fn;}observe(){}disconnect(){}});
  vi.spyOn(HTMLElement.prototype,'clientWidth','get').mockImplementation(()=>width);
  vi.spyOn(HTMLElement.prototype,'getBoundingClientRect').mockReturnValue({width:800} as DOMRect);
  vi.stubGlobal('getComputedStyle',()=>({fontSize:'28px'}));
  render(<GameProductTitle title="عنوان المنتج الطويل"/>);
  expect(screen.getByRole('heading').style.fontSize).toBe('14px');
  width=900;act(()=>resize());
  expect(screen.getByRole('heading').style.fontSize).toBe('28px');
});
