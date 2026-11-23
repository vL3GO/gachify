import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { ContentReveal, ScrollProgress, useContentReveal } from '../../../app/components/gachify/StoreEffects';

vi.mock('@salla.sa/twilight-theme-engine/hooks/useDocumentClass',()=>({useDocumentClass:vi.fn()}));
vi.mock('../../../app/hooks/useMotionAllowed',()=>({useMotionAllowed:()=>true}));
afterEach(()=>{cleanup();vi.restoreAllMocks();vi.unstubAllGlobals();});
function Card(){const reveal=useContentReveal<HTMLDivElement>();return <div {...reveal} data-testid="card"/>;}
describe('merchant-controlled store effects',()=>{
 it('observes native content only while reveal is enabled and disconnects',()=>{
  const disconnect=vi.fn(),observe=vi.fn();let callback:IntersectionObserverCallback;
  vi.stubGlobal('IntersectionObserver',class{constructor(fn:IntersectionObserverCallback){callback=fn;}observe=observe;disconnect=disconnect;});
  const view=render(<ContentReveal enabled={false}><Card/></ContentReveal>);
  expect(observe).not.toHaveBeenCalled();
  view.rerender(<ContentReveal enabled><Card/></ContentReveal>);
  expect(observe).toHaveBeenCalledOnce();
  act(()=>callback([{isIntersecting:true}] as IntersectionObserverEntry[],{} as IntersectionObserver));
  expect(view.getByTestId('card').className).toContain('is-revealed');
  view.unmount();expect(disconnect).toHaveBeenCalled();
 });
 it('clamps progress and removes its listeners on unmount',()=>{
  let paint:FrameRequestCallback=()=>{};
  vi.stubGlobal('requestAnimationFrame',(fn:FrameRequestCallback)=>{paint=fn;return 1;});
  vi.stubGlobal('cancelAnimationFrame',vi.fn());
  Object.defineProperty(document.documentElement,'scrollHeight',{configurable:true,value:2000});
  Object.defineProperty(window,'innerHeight',{configurable:true,value:1000});
  Object.defineProperty(window,'scrollY',{configurable:true,value:500});
  const remove=vi.spyOn(window,'removeEventListener');const view=render(<ScrollProgress/>);
  act(()=>paint(0));expect(view.container.querySelector('span')?.style.width).toBe('50%');
  Object.defineProperty(window,'scrollY',{configurable:true,value:3000});
  act(()=>{window.dispatchEvent(new Event('scroll'));paint(1);});
  expect(view.container.querySelector('span')?.style.width).toBe('100%');
  view.unmount();expect(remove).toHaveBeenCalledWith('scroll',expect.any(Function));
 });
});
