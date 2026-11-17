import {afterEach,describe,it,expect,vi} from 'vitest';
import {withVersionSettings} from '../../app/lib/versionSettings';
const context=vi.hoisted(()=>({draftId:'17' as string|null,versionId:'23'}));
vi.mock('@salla.sa/twilight-theme-engine/tanstack',()=>({getTwilightContext:()=>context,updateTwilightContext:(patch:object)=>Object.assign(context,patch)}));
afterEach(()=>{vi.unstubAllGlobals();context.draftId='17';});
describe('version settings bootstrap',()=>{
  it('loads server settings by version and restores the draft for the page blocks',async()=>{vi.stubGlobal('window',undefined);await expect(withVersionSettings(async()=>{expect(context).toEqual({draftId:null,versionId:'23'});return 'settings';})).resolves.toBe('settings');expect(context.draftId).toBe('17');});
  it('restores the draft even if the settings request fails',async()=>{vi.stubGlobal('window',undefined);await expect(withVersionSettings(()=>{throw new Error('offline');})).rejects.toThrow('offline');expect(context.draftId).toBe('17');});
  it('leaves browser requests and live-store contexts unchanged',async()=>{await withVersionSettings(()=>expect(context.draftId).toBe('17'));vi.stubGlobal('window',undefined);context.draftId=null;await withVersionSettings(()=>expect(context.draftId).toBeNull());});
});
