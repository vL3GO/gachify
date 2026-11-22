import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { home } from '@salla.sa/twilight-theme-engine/api/home';
import { Home } from '@salla.sa/twilight-theme-engine/routes/home';
import type { HomeComponentData } from '@salla.sa/twilight-theme-engine/types';

export function EditableHome({components}:{components:HomeComponentData[]}) {
  // The preview server can answer with an empty layout before the browser has the draft headers.
  const {data}=useQuery({...home.queries.components(),enabled:components.length===0,refetchOnMount:'always',retry:false});
  const blocks=useMemo(()=>(components.length?components:data??components).map(block=>({...block,path:block.path?.replace(/^home\./,'')})),[components,data]);
  return <div className="gf-store-home"><Home.Component components={blocks}/></div>;
}
