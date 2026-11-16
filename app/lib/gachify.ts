import type { Product } from '@salla.sa/twilight-theme-engine/types';
import { gachifyApi } from './gachifyApi';

export const ASSETS = 'https://api.gachify.sa/assets';
export const GAMES = [
  { key: 'genshin', name: 'Genshin Impact', ar: 'جينشن إمباكت', category: 1561699070, installments: 716349953, color: '#e7be69' },
  { key: 'hsr', name: 'Honkai: Star Rail', ar: 'هونكاي: ستار ريل', category: 1267687825, installments: 293078788, color: '#bba0ef' },
  { key: 'zzz', name: 'Zenless Zone Zero', ar: 'زينلس زون زيرو', category: 1518415309, installments: 77578498, color: '#e8ad65' },
  { key: 'wuwa', name: 'Wuthering Waves', ar: 'ويذرنق ويفز', category: 311941823, installments: 541134604, color: '#80bfe7' },
  { key: 'marvel', name: 'Marvel Rivals', ar: 'مارفل رايفلز', category: 1062284423, installments: 1915629069, color: '#e5ce61' },
] as const;
export type Game = typeof GAMES[number];
export type GameKey = Game['key'];

export function categoryId(game: Game, settings: object | undefined, installments = false): number {
  const raw = (settings as Record<string, unknown> | undefined)?.[`gachify_${installments ? 'installments' : 'category'}_${game.key}`];
  const selected=Array.isArray(raw)?raw[0]:raw;
  const picked=selected&&typeof selected==='object'?(selected as {value?:unknown;id?:unknown}).value??(selected as {id?:unknown}).id:selected;
  const value = Number(picked ?? (installments ? game.installments : game.category));
  return Number.isSafeInteger(value) && value > 0 ? value : installments ? game.installments : game.category;
}

export function detectGame(title: string): Game | undefined {
  const text = title.normalize('NFKC').toLowerCase().replace(/[^a-z\u0600-\u06ff]/g, '');
  return GAMES.find(game => text.includes(game.name.toLowerCase().replace(/[^a-z]/g, '')) || text.includes(game.ar.replace(/\s/g, '')));
}

export function packImage(game: GameKey, title: string, fallback = ''): string {
  const text = title.replace(/[٠-٩]/g, digit => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));
  const amount = Number(text.match(/\d[\d,]*/)?.[0]?.replace(/,/g, ''));
  if (game === 'marvel') return [100, 500, 1000, 2180, 5680, 11680].includes(amount) ? `${ASSETS}/topup/marvel/lattice-${amount}.webp` : fallback;
  const tiers: Record<number, number> = {60:60,300:330,330:330,980:1090,1090:1090,1980:2240,2240:2240,3280:3880,3880:3880,6480:8080,8080:8080};
  const tier = amount > 8080 || /تسجيل\s*(?:الدخول|دخول)/.test(text) ? 8080 : tiers[amount];
  return tier ? `${ASSETS}/topup/modern/${game}/${tier}.webp?v=20261010` : fallback;
}

export function productImage(product: Product, game?: GameKey): string {
  const raw = product.image;
  const fallback = typeof raw === 'string' ? raw : raw?.url || '';
  const resolved=game??detectGame(product.name)?.key;
  return resolved ? packImage(resolved, product.name, fallback) : fallback;
}

export function responsePrice(value: unknown): number {
  if(!value || typeof value !== 'object')throw new Error('تعذر تأكيد السعر الحالي.');
  const response=value as {success?:boolean;price?:unknown;data?:{price?:unknown}};
  const raw=response.data?.price??response.price;
  if(response.success===false || !['number','string'].includes(typeof raw) || String(raw).trim()==='' || !Number.isFinite(Number(raw)) || Number(raw)<0)throw new Error('تعذر تأكيد السعر الحالي.');
  return Number(raw);
}

export function region(value: string): string {
  const text = value.toLowerCase().replace(/[^a-z\u0600-\u06ff]/g, '');
  if (/america|أمريكا|امريكا|na$/.test(text)) return 'america';
  if (/europe|eu$|أوروبا|اوروبا/.test(text)) return 'eu';
  if (/tw|hk|mo|تايوان/.test(text)) return 'tw';
  if (/sea|جنوب/.test(text)) return 'sea';
  if (/asia|آسيا|اسيا/.test(text)) return 'asia';
  return text;
}

export interface GameProfile { game: string; uid: string; server: string; username: string; verifiedAt:number; level?: number; imageUrl?: string; avatar?: string; }

export function verificationMatches(profile:GameProfile|null,game:GameKey,fields:{uid:string;server:string},now=Date.now()):boolean {
  return !!profile&&profile.game===game&&profile.uid===fields.uid&&region(profile.server)===region(fields.server)&&now-profile.verifiedAt>=0&&now-profile.verifiedAt<=60000;
}

export async function verifyAccount(game: GameKey, uid: string, server: string, signal: AbortSignal): Promise<GameProfile> {
  if (!(game === 'marvel' ? /^\d{1,20}$/ : /^\d{9,10}$/).test(uid) || !server) throw new Error('أدخل UID الصحيح واختر السيرفر.');
  const response = await fetch(gachifyApi('validate-uid.php'), {
    method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({game,uid,server}), signal,
  });
  const data = await response.json();
  if (!response.ok || data.success !== true) throw new Error(data.message || 'تعذر التحقق من الحساب.');
  if (String(data.uid) !== uid || data.game !== game || typeof data.server!=='string' || region(data.server) !== region(server) || typeof data.username !== 'string' || !data.username.trim()) throw new Error('استجابة الحساب لا تطابق بياناتك.');
  return {...data,verifiedAt:Date.now()};
}

export function accountFields(form: HTMLFormElement, options: Array<{id:string|number;name:string}> = []): {uid: string; server: string} {
  let uid = '', server = '';
  for (const field of Array.from(form.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input,select'))) {
    const label = Array.from(field.labels || []).map(item => item.textContent || '').join(' ');
    const id = field.name.match(/^options\[(\d+)\]/)?.[1];
    const name = options.find(option=>String(option.id)===id)?.name || label;
    if (/uid|رقم\s*اللاعب|معرف\s*اللاعب/i.test(name + ' ' + field.name + ' ' + ('placeholder' in field ? field.placeholder : ''))) uid = field.value.trim();
    if (/السيرفر|server|المنطقة/i.test(name)) {
      if (field instanceof HTMLSelectElement) server = field.value ? field.selectedOptions[0]?.textContent?.trim() || '' : '';
      else if (field.type !== 'radio' || field.checked) server = label || field.value;
    }
  }
  return {uid, server};
}
