import {expect,it,vi} from 'vitest';
import {renderToString} from 'react-dom/server';
import {Hero} from '../../../app/components/gachify/Hero';
vi.mock('@salla.sa/twilight-theme-engine/common',()=>({Link:({children,href,...props}:any)=><a href={href} {...props}>{children}</a>}));

it('renders the first banner image where its positioning selector can match before hydration',()=>{
  const root=document.createElement('div');
  root.innerHTML=renderToString(<Hero/>);
  const image=root.querySelector('.gachify-banner-slide>img.gf-home-official-art');
  expect(image).not.toBeNull();
  expect(image?.getAttribute('src')).not.toContain('api.gachify.sa');
  expect(image?.getAttribute('src')).toContain('hero-main-v6');
  expect(image?.getAttribute('fetchPriority')?.toLowerCase()).toBe('high');
});
