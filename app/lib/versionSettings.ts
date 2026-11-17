import {getTwilightContext,updateTwilightContext} from '@salla.sa/twilight-theme-engine/tanstack';

export async function withVersionSettings<T>(load:()=>T|Promise<T>):Promise<T> {
  const draftId=getTwilightContext().draftId;
  if(typeof window!=='undefined'||!draftId)return await load();
  // Salla accepts the version for settings; the draft header is for placed blocks.
  updateTwilightContext({draftId:null});
  try{return await load();}
  finally{updateTwilightContext({draftId});}
}
