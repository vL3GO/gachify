import { useEffect, useState } from 'react';

const endpoint='https://api.gachify.sa/character-avatars.php';
export function CharacterAvatar() {
  const [url,setUrl]=useState('');
  useEffect(()=>{
    const controller=new AbortController();let active=true;
    void fetch(`${endpoint}?v=tcg2`,{credentials:'omit',cache:'no-cache',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(10000)])})
      .then(response=>{if(!response.ok)throw new Error('avatar');return response.json();})
      .then(async (data:{avatars?:{file?:unknown}[]})=>{
        let last='';try{last=sessionStorage.getItem('gachify:last-character-avatar')||'';}catch{}
        const files=(Array.isArray(data.avatars)?data.avatars:[]).map(item=>item.file).filter((file):file is string=>typeof file==='string'&&/^(genshin|hsr|zzz|wuwa)\/[A-Za-z0-9_-]+\.png$/.test(file));
        const choices=files.length>1?files.filter(file=>file!==last):files;
        if(!choices.length)return;
        const random=new Uint32Array(1);crypto.getRandomValues(random);
        const file=choices[random[0]%choices.length],imageUrl=`${endpoint}?image=${encodeURIComponent(file)}`;
        const image=new Image();image.src=imageUrl;await image.decode();
        if(!active)return;setUrl(imageUrl);try{sessionStorage.setItem('gachify:last-character-avatar',file);}catch{}
      }).catch(()=>{});
    return()=>{active=false;controller.abort();};
  },[]);
  return url?<img className="gachify-character-avatar" src={url} alt="" width="40" height="40"/>:<i className="sicon-user" aria-hidden="true"/>;
}
