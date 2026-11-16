import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { useGameTabsAutoscroll } from '../../app/hooks/useGameTabsAutoscroll';
function Tabs(){const ref=useGameTabsAutoscroll<HTMLDivElement>();return <div ref={ref} data-testid="tabs"><button>Game</button></div>;}
let desktop=true,reduced=false;
beforeEach(()=>{vi.useFakeTimers();desktop=true;reduced=false;vi.spyOn(window,'matchMedia').mockImplementation(query=>({matches:query.includes('min-width')?desktop:reduced} as MediaQueryList));});
afterEach(()=>{cleanup();vi.useRealTimers();vi.restoreAllMocks();});
function setup(){const view=render(<Tabs/>),list=view.getByTestId('tabs');Object.defineProperties(list,{scrollWidth:{value:1500},clientWidth:{value:1200},scrollLeft:{value:0,writable:true}});vi.spyOn(list,'getBoundingClientRect').mockReturnValue({top:50,bottom:150} as DOMRect);vi.spyOn(list.firstElementChild!,'getBoundingClientRect').mockReturnValue({width:284} as DOMRect);list.style.direction='rtl';list.style.columnGap='16px';list.scrollBy=vi.fn();list.scrollTo=vi.fn();return{...view,list};}
describe('original game tab motion',()=>{
 it('moves one tab smoothly in RTL and returns at the end',()=>{const {list}=setup();act(()=>vi.advanceTimersByTime(4500));expect(list.scrollBy).toHaveBeenCalledWith({left:-300,behavior:'smooth'});list.scrollLeft=-300;act(()=>vi.advanceTimersByTime(4500));expect(list.scrollTo).toHaveBeenCalledWith({left:0,behavior:'smooth'});});
 it('pauses for interaction and stops timers on unmount',()=>{const {list,unmount}=setup();fireEvent.pointerDown(list);act(()=>vi.advanceTimersByTime(4500));expect(list.scrollBy).not.toHaveBeenCalled();act(()=>vi.advanceTimersByTime(4500));expect(list.scrollBy).toHaveBeenCalledOnce();unmount();act(()=>vi.advanceTimersByTime(9000));expect(list.scrollBy).toHaveBeenCalledOnce();});
 it('respects mobile and reduced motion',()=>{const {list}=setup();desktop=false;act(()=>vi.advanceTimersByTime(4500));desktop=true;reduced=true;act(()=>vi.advanceTimersByTime(4500));expect(list.scrollBy).not.toHaveBeenCalled();});
});
