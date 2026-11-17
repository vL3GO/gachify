import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import type {Product} from '@salla.sa/twilight-theme-engine/types';
import {GameAccountFields} from '../../../app/components/gachify/GameAccountFields';

vi.mock('../../../app/hooks/useGameAccounts',()=>({useGameAccounts:()=>({accounts:[],message:'',save:vi.fn(),remove:vi.fn(),pending:false})}));
afterEach(cleanup);
it('posts the selected Salla server option and keeps required UID/server validation',()=>{
  const onChange=vi.fn();
  const product={id:1,options:[{id:10,name:'UID',required:true},{id:20,name:'السيرفر',required:true,details:[{id:21,name:'Asia'},{id:22,name:'Europe'}]}]} as Product;
  const {container}=render(<form><GameAccountFields product={product} game="genshin" profile={null} onChange={onChange}/></form>);
  const form=container.querySelector('form')!;
  expect(form.checkValidity()).toBe(false);
  fireEvent.change(screen.getByLabelText(/UID/),{target:{value:'701389235'}});
  fireEvent.click(screen.getByRole('radio',{name:'Europe',exact:true}));
  expect(form.checkValidity()).toBe(true);
  expect(new FormData(form).getAll('options[20]')).toEqual(['22']);
  expect(new FormData(form).get('options[10]')).toBe('701389235');
  expect(onChange).toHaveBeenLastCalledWith({uid:'701389235',server:'Europe'});
  fireEvent.click(screen.getByRole('radio',{name:'Asia',exact:true}));
  expect(new FormData(form).getAll('options[20]')).toEqual(['21']);
  expect(onChange).toHaveBeenLastCalledWith({uid:'701389235',server:'Asia'});
});
