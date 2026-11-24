import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { ProductDescription } from '../../../app/components/product/ProductDetails';
import { GameProductIntro } from '../../../app/components/gachify/GameProductIntro';
import type { Product } from '@salla.sa/twilight-theme-engine/types';
vi.mock('@salla.sa/twilight-theme-engine/i18n',()=>({useTranslation:()=>({t:(key:string)=>key})}));
afterEach(()=>{cleanup();vi.restoreAllMocks();});
const product={description:'<p>تفاصيل الباقة</p>',has_read_more:true} as Product;
it('uses merchant description data and never invents content for an empty description',()=>{
 const view=render(<GameProductIntro product={{...product,description:''}}/>);
 expect(view.container.querySelector('.gr-product-description')).toBeNull();
 expect(view.getByRole('heading',{name:'بيانات حسابك'})).toBeTruthy();
 view.rerender(<GameProductIntro product={product}/>);
 expect(view.getByText('تفاصيل الباقة')).toBeTruthy();
});
it('uses three computed lines plus padding and toggles both directions',()=>{
 vi.spyOn(HTMLElement.prototype,'scrollHeight','get').mockReturnValue(300);
 const view=render(<ProductDescription gameLayout product={product}/>);
 const article=view.container.querySelector<HTMLElement>('#more-content')!;
 expect(article.style.maxHeight).toBe('110px');
 const button=view.getByRole('button',{name:'اضغط هنا لقراءة المزيد'});
 fireEvent.click(button);expect(article.style.maxHeight).toBe('none');expect(button.textContent).toBe('عرض أقل');
 fireEvent.click(button);expect(article.style.maxHeight).toBe('110px');expect(button.getAttribute('aria-expanded')).toBe('false');
});
it('shows short descriptions in full without a redundant expansion button',()=>{
 vi.spyOn(HTMLElement.prototype,'scrollHeight','get').mockReturnValue(70);
 const view=render(<ProductDescription gameLayout product={product}/>);
 expect(view.queryByRole('button')).toBeNull();
 expect(view.container.querySelector<HTMLElement>('#more-content')?.style.maxHeight).toBe('none');
});
