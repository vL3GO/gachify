import { GAMES, type GameKey } from './gachify';

export function normalizeSearch(value:string):string {
  return value.normalize('NFKC').toLowerCase().replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/[\u064B-\u065F\u0670ـ]/g,'').replace(/[٠-٩]/g,digit=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit))).replace(/[^a-z0-9\u0600-\u06ff]+/g,' ').trim().replace(/\s+/g,' ');
}
const aliases:Record<GameKey,string[]>={genshin:['قنشن','جنشن','جينشن','قنشن امباكت','gi','genshin'],hsr:['هونكاي','ستار ريل','ستارريل','hsr','starrail'],zzz:['زينلس','زنلس','زينليس','zzz','zenless'],wuwa:['وذرنق','ويذرنق','وذرينق','ويذرينق','وذرنق ويفز','wuwa','wuthering'],marvel:['مارفل','مارفل رايفلز','marvel']};
export function parseSearch(value:string) {
 const installments=/تمارا|أقساط|اقساط|tamara|installments/i.test(value);
 let query=` ${normalizeSearch(value.replace(/تمارا|أقساط|اقساط|tamara|installments/gi,' '))} `;
 const candidates=GAMES.flatMap(game=>[game.name,game.ar,...aliases[game.key]].map(name=>({game,key:normalizeSearch(name)}))).sort((a,b)=>b.key.length-a.key.length);
 const found=candidates.find(item=>query.includes(` ${item.key} `));
 if(found)query=query.replace(` ${found.key} `,' ');
 return {game:found?.game,terms:query.trim().split(' ').filter(Boolean),installments};
}
