import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, waitFor } from '@testing-library/react';
import { CharacterAvatar } from '../../../app/components/gachify/CharacterAvatar';
afterEach(()=>{cleanup();vi.unstubAllGlobals();sessionStorage.clear();});
it('loads a validated character image and avoids the previous choice',async()=>{
 sessionStorage.setItem('gachify:last-character-avatar','genshin/furina.png');
 vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:true,json:async()=>({avatars:[{file:'genshin/furina.png'},{file:'hsr/march.png'},{file:'https://example.com/track.png'}]})}));
 vi.stubGlobal('Image',class{src='';decode(){return Promise.resolve();}});
 const view=render(<CharacterAvatar/>);
 await waitFor(()=>expect(view.container.querySelector('img')?.getAttribute('src')).toContain('image=hsr%2Fmarch.png'));
 expect(sessionStorage.getItem('gachify:last-character-avatar')).toBe('hsr/march.png');
});
it('keeps the account icon usable when the service fails',async()=>{
 const request=vi.fn().mockRejectedValue(new Error('offline'));vi.stubGlobal('fetch',request);
 const view=render(<CharacterAvatar/>);
 await waitFor(()=>expect(request).toHaveBeenCalledOnce());
 expect(view.container.querySelector('i.sicon-user')).not.toBeNull();
 expect(view.container.querySelector('img')).toBeNull();
});
