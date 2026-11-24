import { renderToString } from 'react-dom/server';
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

it('uses the merchant title without adding a shipping prefix',()=>{
 const plain=document.createElement('div');plain.innerHTML=renderToString(<GameProductTitle title="60 كريستال"/>);
 expect(plain.querySelector('h1')?.textContent).toBe('60 كريستال');
 const root=document.createElement('div');root.innerHTML=renderToString(<GameProductTitle title={'\u200fشحن 60 كريستال'}/>);
 expect(root.querySelector('h1')?.textContent).toBe('\u200fشحن 60 كريستال');
});
