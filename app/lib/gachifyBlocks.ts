import { GAMES, categoryId, type Game } from './gachify';
export interface GameBinding {game:Game;category:number;installments:number;products:number[];installmentProducts:number[]}
function value(raw:unknown):unknown {const item=Array.isArray(raw)?raw[0]:raw;return item&&typeof item==='object'?(item as {value?:unknown;id?:unknown}).value??(item as {id?:unknown}).id:item;}
export function pickedIds(raw:unknown):number[]{return [...new Set((Array.isArray(raw)?raw:raw==null?[]:[raw]).map(item=>Number(value(item))).filter(id=>Number.isSafeInteger(id)&&id>0))];}
export function gameBindings(raw:unknown,settings?:object):GameBinding[]{
 const rows=raw===undefined?GAMES.map(game=>({game:game.key})):Array.isArray(raw)?raw:[];
 const used=new Set<string>();
 return rows.flatMap(row=>{
  if(!row||typeof row!=='object')return [];
  const item=row as Record<string,unknown>,field=(name:string)=>item[name]??item[`games.${name}`]??Object.entries(item).find(([key])=>key.endsWith('.'+name))?.[1];
  const game=GAMES.find(game=>game.key===value(field('game')));if(!game||used.has(game.key))return [];used.add(game.key);
  return [{game,category:pickedIds(field('category'))[0]??categoryId(game,settings),installments:pickedIds(field('installments'))[0]??categoryId(game,settings,true),products:pickedIds(field('products')),installmentProducts:pickedIds(field('installment_products'))}];
 });
}
