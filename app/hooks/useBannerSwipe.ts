import { useRef, useState, type PointerEvent, type MouseEvent } from 'react';

export function useBannerSwipe(change:(direction:number)=>void,enabled=true){
 const pointer=useRef<{id:number;x:number;y:number;moved:boolean}|null>(null);
 const suppressUntil=useRef(0);const [dragging,setDragging]=useState(false);
 const finish=(event:PointerEvent<HTMLElement>,cancelled=false)=>{
  const start=pointer.current;if(!start||event.pointerId!==start.id)return;
  const dx=event.clientX-start.x,dy=event.clientY-start.y;pointer.current=null;setDragging(false);
  if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);
  if(start.moved)suppressUntil.current=Date.now()+500;
  if(!cancelled&&Math.abs(dx)>=Math.max(35,.05*event.currentTarget.clientWidth)&&Math.abs(dx)>Math.abs(dy))change(dx<0?1:-1);
 };
 return {dragging,handlers:{
  onDragStart:(event:MouseEvent<HTMLElement>)=>event.preventDefault(),
  onPointerDown:(event:PointerEvent<HTMLElement>)=>{
   if(!enabled||(event.target as Element).closest('.gr-hero-cta')||event.button!==0||pointer.current||event.pointerType==='pen')return;
   pointer.current={id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
   if(event.pointerType==='mouse')event.currentTarget.setPointerCapture(event.pointerId);setDragging(true);
  },
  onPointerMove:(event:PointerEvent<HTMLElement>)=>{if(pointer.current?.id===event.pointerId&&Math.abs(event.clientX-pointer.current.x)>8)pointer.current.moved=true;},
  onPointerUp:(event:PointerEvent<HTMLElement>)=>finish(event),
  onPointerCancel:(event:PointerEvent<HTMLElement>)=>finish(event,true),
  onLostPointerCapture:()=>{pointer.current=null;setDragging(false);},
  onClickCapture:(event:MouseEvent<HTMLElement>)=>{if(Date.now()<suppressUntil.current){event.preventDefault();event.stopPropagation();}},
 }};
}
