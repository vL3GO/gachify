export interface Wish {id:string;name:string;time:string;rank:3|4|5;banner:string;}
export interface WishAccount {key:string;game:string;uid:string;list:Wish[];manual:Record<string,{pity:number;guarantee:string;guaranteeSource?:string}>;}
export interface WishStats {total:number;counts:Record<number,number>;pity:number;pityKnown:boolean;pity4:number;pity4Known:boolean;average:number|null;best:number|null;worst:number|null;drops:Array<Wish&{interval:number|null;observed:number}>;months:Array<{month:string;count:number}>;items:Array<{name:string;rank:number;count:number}>;}
export const pityData: {
 games:Record<string,{name:string;ar:string;banners:Record<string,string>}>;
 banner:(game:string,value:string)=>string;
 parse:(input:unknown,game?:string,uid?:string)=>WishAccount[];
 merge:(existing:WishAccount[],incoming:WishAccount[])=>{accounts:WishAccount[];added:number;duplicates:number};
 stats:(list:Wish[])=>WishStats;
 sort:(list:Wish[])=>Wish[];
};
export const pityImport: {
 configs:Record<string,{source:string;guide:string;pools:string[]}>;
 command:(game:string)=>string;
 validate:(game:string,value:string)=>string;
 collect:(game:string,value:string,options:{endpoint?:string;signal?:AbortSignal;onProgress?:(progress:{count:number;index:number;banners:number;page:number})=>void})=>Promise<{game:string;uid:string;list:Wish[]}>;
};
export const guarantee:{resolve:(account:WishAccount,pool:string)=>{state:string;reason:string};text:(result:{state:string;reason:string})=>string};
export const pityLooks:{isLimited:(game:string,pool:string)=>boolean;imageUrl:(game:string,name:string)=>Promise<string|null>};
