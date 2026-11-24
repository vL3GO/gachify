/** @vitest-environment node */
import {expect,it,vi} from 'vitest';
import {renderToString} from 'react-dom/server';
import {GachifyHeader} from '../../../app/components/gachify/Header';
vi.mock('@salla.sa/twilight-theme-engine/providers',()=>({useTwilight:()=>({store:{name:'Gachify'},theme:{settings:{}}})}));
vi.mock('@salla.sa/twilight-theme-engine/hooks/HookSlot',()=>({HookSlot:()=>null}));
vi.mock('@salla.sa/twilight-theme-engine/common',()=>({Link:({children,href,...props}:any)=><a href={href} {...props}>{children}</a>}));
vi.mock('@tanstack/react-router',()=>({useRouterState:()=>'/'}));
vi.mock('../../../app/components/gachify/CharacterAvatar',()=>({CharacterAvatar:()=><i className="sicon-user"/>}));
it('server-renders the real account trigger without the deferred five-row menu placeholder',()=>{
 const html=renderToString(<GachifyHeader/>);
 expect(html).toContain('<salla-user-menu');
 expect(html).toContain('slot="trigger"');
 expect(html).not.toContain('s-skeleton-menu-icon');
});
