import {ASSETS,cacheAsset} from './asset-cache.mjs';
let cancelled=false;const controller=new AbortController();
self.onmessage=async({data})=>{
 if(data?.kind==='cancel'){cancelled=true;controller.abort();return;}
 if(data?.kind!=='prepare')return;
 try{
  for(const a of ASSETS){
   const ok=await cacheAsset(a,{download:data.download,signal:controller.signal,onProgress:(loaded,total)=>self.postMessage({kind:'progress',asset:a.kind,loaded,total})});
   if(!ok){self.postMessage({kind:'missing'});return;}
  }
  if(!cancelled)self.postMessage({kind:'ready'});
 }catch(e){if(!cancelled)self.postMessage({kind:'error',error:String(e)});}
};
