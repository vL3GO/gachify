import {describe,it,expect} from 'vitest';
import {gameBindings,pickedIds} from '../../app/lib/gachifyBlocks';
import {categoryId,GAMES} from '../../app/lib/gachify';
describe('editor game bindings',()=>{
 it('reads store pickers and preserves explicitly selected product ids',()=>{const [binding]=gameBindings([{'games.game':[{value:'genshin'}],'games.category':[{id:123}],'games.products':[{id:41},{value:42}]}]);expect(binding.category).toBe(123);expect(binding.products).toEqual([41,42]);});
 it('honors an empty collection and rejects unknown or duplicate games',()=>{expect(gameBindings([])).toEqual([]);expect(gameBindings([{game:'unknown'},{game:'hsr'},{game:'hsr'}])).toHaveLength(1);});
 it('reads normalized collections and global menu collections',()=>{expect(gameBindings([{game:'zzz',category:31}])[0].category).toBe(31);expect(gameBindings([{'gachify_menu_games.game':[{value:'wuwa'}],'gachify_menu_games.category':[{value:32}]}])[0].category).toBe(32);});
 it('accepts numeric legacy settings and new category pickers',()=>{expect(categoryId(GAMES[0],{gachify_category_genshin:[{value:77}]})).toBe(77);expect(categoryId(GAMES[0],{gachify_category_genshin:78})).toBe(78);});
 it('rejects invalid product ids and deduplicates selections',()=>{expect(pickedIds([{value:4},{id:4},-2,'invalid',null,1.5])).toEqual([4]);});
});
