import type { GameKey } from './gachify';

export const SERVERS = [{id:'eu',name:'أوروبا',offset:1},{id:'asia',name:'آسيا',offset:8},{id:'america',name:'أمريكا',offset:-5},{id:'tw',name:'TW / HK / MO',offset:8},{id:'sea',name:'SEA',offset:8}];
export interface Banner {id?:number;name:string;image?:string;backupImage?:string;artKind?:'scene'|'splash'|'portrait';times:Record<string,{start:number;end:number}>;}
const cached=new Map<GameKey,{at:number;rows:Banner[]}>();
const cleanArt:Record<string,string>={'genshin:10000114':'genshin-skirk','genshin:10000112':'genshin-escoffier','hsr:1505':'hsr-evanescia','hsr:1503':'hsr-pearl','zzz:1641':'zzz-phoenix','zzz:1561':'zzz-velina'};
const sources: Partial<Record<GameKey,{url:string;offset:number;clocks:string[]}>> = {
  genshin:{url:'https://api.ennead.cc/mihoyo/genshin/calendar',offset:8,clocks:['14:59','17:59']},
  hsr:{url:'https://api.ennead.cc/mihoyo/starrail/calendar',offset:1,clocks:['11:59','15:00']},
  zzz:{url:'https://api.ennead.cc/mihoyo/zenless/calendar',offset:8,clocks:['11:59','14:59']},
  wuwa:{url:'https://raw.githubusercontent.com/Sanma5657/wuwa-wiki-public/main/events.json',offset:8,clocks:[]},
};

export function regionalTimes(start: number,end: number,offset: number,clocks: string[]) {
  const endDate=new Date(end+offset*3600000);
  const clock=`${String(endDate.getUTCHours()).padStart(2,'0')}:${String(endDate.getUTCMinutes()).padStart(2,'0')}`;
  const startDate=new Date(start+offset*3600000);
  const regionalStart=startDate.getUTCHours()===12&&startDate.getUTCMinutes()===0;
  return Object.fromEntries(SERVERS.map(server=>[server.id,{start:start+(regionalStart?(offset-server.offset)*3600000:0),end:end+(clocks.includes(clock)?(offset-server.offset)*3600000:0)}]));
}

export async function calendar(game: GameKey,signal: AbortSignal): Promise<Banner[]> {
  const saved=cached.get(game);if(saved&&Date.now()-saved.at<180000)return saved.rows;
  const source=sources[game]; if(!source)return [];
  const response=await fetch(source.url,{signal,credentials:'omit',referrerPolicy:'no-referrer'});
  if(!response.ok)throw new Error('تعذر تحديث البانر.');
  const payload=await response.json(); const result:Banner[]=[];
  if(game==='wuwa') {
    if(!Array.isArray(payload.list)||!Array.isArray(payload.servers))throw new Error('جدول البانر غير متاح.');
    const versions:string[]=payload.list.flatMap((group:{child?:Array<{ver?:string[]}>})=>(group.child||[]).flatMap(item=>item.ver||[])).filter((value:unknown)=>typeof value==='string'&&/^\d+(?:\.\d+){1,2}$/.test(value));
    const version=versions.sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})).at(-1);
    let names:Record<string,string>={};
    if(version)try {
      const catalog=await fetch(`https://static.nanoka.cc/ww/${version}/character.json`,{signal,credentials:'omit',referrerPolicy:'no-referrer'});
      if(catalog.ok)for(const [id,value] of Object.entries(await catalog.json())){const name=(value as {en?:unknown})?.en;if(/^\d+$/.test(id)&&typeof name==='string'&&name.trim()&&name.length<=100)names[id]=name.trim();}
    }catch{if(signal.aborted)throw new Error('تم إلغاء تحديث البانر.');}
    for(const group of payload.list)for(const item of group.child||[]) {
      if(item.type!==1||!Number.isSafeInteger(Number(item.drops?.[0]?.id)))continue;
      const times=Object.fromEntries(SERVERS.map(server=>{const index=payload.servers.findIndex((entry:{utc:number})=>Number(entry.utc)===server.offset);return [server.id,{start:Date.parse(item.time?.[index]?.[0]),end:Date.parse(item.time?.[index]?.[1])}];}));
      const path=typeof item.img==='string'&&/^Common\/Image\/BgCg\/T_RoleShare_[A-Za-z0-9_]+$/.test(item.img)?item.img:'';
      result.push({id:Number(item.drops?.[0]?.id),name:names[String(item.drops?.[0]?.id)]||(typeof item.name==='string'?item.name:'بانر الشخصيات'),image:path?`https://raw.githubusercontent.com/555me/Wuthering-Waves-GameAssets/main/UI/UIResources/${path}.png`:undefined,artKind:'scene',times});
    }
  } else {
    if(!Array.isArray(payload.banners))throw new Error('جدول البانر غير متاح.');
    for(const item of payload.banners) {
      if(game==='zzz'&&item.banner_type!=='GACHA_TYPE_CHARACTER_UP')continue;
      const characters=(game==='zzz'?item.agents:item.characters)||[];
      const start=Number(item.start_time)*1000,end=Number(item.end_time)*1000;
      if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start)continue;
      for(const character of characters)if(typeof character.name==='string'&&(Number(character.rarity)===5||character.rarity==='S'))result.push({id:Number(character.id),name:character.name,times:regionalTimes(start,end,source.offset,source.clocks)});
    }
  }
  if(result.some(row=>Object.values(row.times).some(time=>!Number.isFinite(time.start)||!Number.isFinite(time.end)||time.start<=0||time.end<=time.start)))throw new Error('موعد البانر غير متاح حاليًا.');
  cached.set(game,{at:Date.now(),rows:result});return result;
}

export async function bannerArtwork(game:GameKey,result:Banner[],signal:AbortSignal):Promise<Banner[]> {
  const relevant=result.filter(row=>Object.values(row.times).some(time=>time.end>Date.now()));
  if(relevant.every(row=>row.image))return result;
  if(game==='hsr')for(const row of relevant)if(Number.isSafeInteger(row.id)){row.image=`https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/image/character_portrait/${row.id}.png`;row.artKind='splash';}
  if(game==='genshin')try {
    const response=await fetch('https://gi.yatta.moe/api/v2/en/avatar',{signal,credentials:'omit',referrerPolicy:'no-referrer'});
    if(response.ok){const data=await response.json();for(const row of relevant){const icon=data?.data?.items?.[String(row.id)]?.icon;if(typeof icon==='string'&&/^UI_AvatarIcon_[A-Za-z0-9_]+$/.test(icon)){const token=icon.slice('UI_AvatarIcon_'.length);row.image=`https://static.nanoka.cc/assets/gi/UI_Gacha_AvatarImg_${token}.webp`;row.backupImage=`https://gi.yatta.moe/assets/UI/UI_Gacha_AvatarImg_${token}.png`;row.artKind='splash';}}}
  }catch{if(signal.aborted)throw new Error('تم إلغاء تحديث البانر.');}
  if(game==='zzz')try {
    const manifest=await fetch('https://static.nanoka.cc/manifest.json',{signal,credentials:'omit',referrerPolicy:'no-referrer'}).then(response=>response.json());
    for(const version of new Set([manifest?.zzz?.live,manifest?.zzz?.latest])) {
      if(typeof version!=='string'||!/^\d+(?:\.\d+){1,2}$/.test(version))continue;
      const data=await fetch(`https://static.nanoka.cc/zzz/${version}/character.json`,{signal,credentials:'omit',referrerPolicy:'no-referrer'}).then(response=>response.json());
      for(const row of relevant){const icon=data?.[String(row.id)]?.icon;if(!row.image&&typeof icon==='string'&&/^IconRole[A-Za-z0-9_]+$/.test(icon)){row.image=`https://static.nanoka.cc/assets/zzz/${icon}.webp`;row.artKind='portrait';}}
      if(relevant.every(row=>row.image))break;
    }
  }catch{if(signal.aborted)throw new Error('تم إلغاء تحديث البانر.');}
  for(const row of relevant){const clean=cleanArt[`${game}:${row.id}`];if(clean){row.image=`https://api.gachify.sa/assets/banners/clean-v2/${clean}.webp`;row.artKind='scene';}}
  return [...result];
}
