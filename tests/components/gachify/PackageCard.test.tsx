import {afterEach,describe,it,expect,vi} from 'vitest';
import {render,screen,cleanup,fireEvent} from '@testing-library/react';
import type {Product} from '@salla.sa/twilight-theme-engine/types';
import {PackageCard} from '../../../app/components/gachify/PackageCard';
vi.mock('@salla.sa/twilight-theme-engine/common',()=>({Link:({href,children,...props}:any)=><a href={href} {...props}>{children}</a>,CurrencySymbol:()=> <span>SAR</span>}));
afterEach(cleanup);
const product=(name:string)=>({id:123,name,price:3,regular_price:5} as Product);
describe('native game package card',()=>{
 it('normalizes Arabic pack amounts and keeps required options on the product page',()=>{const {container}=render(<PackageCard product={product('شحن ٣,٨٨٠ جينيسيس كريستال')} game="genshin"/>);expect(screen.getByText('3880')).toBeTruthy();expect(container.querySelector('.gf-card-buy')?.getAttribute('href')).toBe('/-/p123');});
 it('does not turn a subscription duration into currency',()=>{const {container}=render(<PackageCard product={product('اشتراك 30 يوم Welkin')} game="genshin"/>);expect(container.querySelector('.gf-title-text')?.textContent).toBe('اشتراك 30 يوم Welkin');});
 it('preserves the login package label',()=>{render(<PackageCard product={product('شحن جينيسيس كريستال (تسجيل دخول)')} game="genshin"/>);expect(screen.getByText('∞')).toBeTruthy();});
 it('retains the quick picker selection action',()=>{const select=vi.fn();render(<PackageCard product={product('60 جينيسيس كريستال')} game="genshin" selected onSelect={select}/>);fireEvent.click(screen.getByRole('button'));expect(select).toHaveBeenCalledOnce();expect(screen.getByRole('button').getAttribute('aria-pressed')).toBe('true');});
});
