import {afterEach,expect,it,vi} from 'vitest';
import {act,cleanup,renderHook} from '@testing-library/react';
import {useBannerSwipe} from '../../app/hooks/useBannerSwipe';
afterEach(cleanup);
it('does not capture or change banners when the merchant disables dragging',()=>{
 const change=vi.fn(),capture=vi.fn(),{result}=renderHook(()=>useBannerSwipe(change,false));
 const event=(x:number)=>({pointerId:1,clientX:x,clientY:10,button:0,pointerType:'mouse',target:document.createElement('img'),currentTarget:{clientWidth:600,setPointerCapture:capture}} as any);
 act(()=>result.current.handlers.onPointerDown(event(200)));act(()=>result.current.handlers.onPointerUp(event(50)));
 expect(capture).not.toHaveBeenCalled();expect(change).not.toHaveBeenCalled();
});
it('changes one banner for a horizontal swipe and suppresses the resulting click',()=>{
 const change=vi.fn(),{result}=renderHook(()=>useBannerSwipe(change));
 const currentTarget={clientWidth:600,setPointerCapture:vi.fn(),hasPointerCapture:()=>true,releasePointerCapture:vi.fn()};
 const event=(x:number,y=10)=>({pointerId:1,clientX:x,clientY:y,button:0,pointerType:'mouse',target:document.createElement('img'),currentTarget} as any);
 act(()=>result.current.handlers.onPointerDown(event(200)));act(()=>result.current.handlers.onPointerMove(event(100)));act(()=>result.current.handlers.onPointerUp(event(100)));
 expect(change).toHaveBeenCalledWith(1);const click={preventDefault:vi.fn(),stopPropagation:vi.fn()} as any;result.current.handlers.onClickCapture(click);expect(click.preventDefault).toHaveBeenCalled();
});
it('ignores vertical scrolling and cancelled gestures',()=>{
 const change=vi.fn(),{result}=renderHook(()=>useBannerSwipe(change));const currentTarget={clientWidth:600,setPointerCapture:vi.fn(),hasPointerCapture:()=>false};
 const event=(x:number,y:number)=>({pointerId:1,clientX:x,clientY:y,button:0,pointerType:'touch',target:document.createElement('img'),currentTarget} as any);
 act(()=>result.current.handlers.onPointerDown(event(200,10)));act(()=>result.current.handlers.onPointerUp(event(150,200)));expect(change).not.toHaveBeenCalled();
 act(()=>result.current.handlers.onPointerDown(event(200,10)));act(()=>result.current.handlers.onPointerCancel(event(100,10)));expect(change).not.toHaveBeenCalled();
});
