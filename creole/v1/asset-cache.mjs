// Immutable Creole assets. Separate from app/service-worker caches shared by PLAY.
const DB='play-beta-creole-weights-v1', STORE='assets';
export const ASSETS=[
 {kind:'wasm',url:'./node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm',sha256:'4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d',size:14848852},
 {kind:'model',url:'./creole-bids-half-storage.onnx',sha256:'e0ce3c26176e4002ecca261c8ea6747a6be81dcc0dc87c8a4a745218624b1b94',size:52747305}
];
const inFlight=new Map();
function open(){return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE);r.onerror=()=>reject(r.error);r.onsuccess=()=>resolve(r.result);});}
async function tx(mode,act){const db=await open();try{return await new Promise((resolve,reject)=>{const t=db.transaction(STORE,mode),r=act(t.objectStore(STORE));let v;r.onsuccess=()=>v=r.result;t.oncomplete=()=>resolve(v);t.onabort=()=>reject(t.error||r.error);t.onerror=()=>reject(t.error||r.error);});}finally{db.close();}}
const get=k=>tx('readonly',s=>s.get(k));
const put=(k,v)=>tx('readwrite',s=>s.put(v,k));
const drop=k=>tx('readwrite',s=>s.delete(k));
const hex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
async function verified(blob,a){if(!(blob instanceof Blob)||blob.size!==a.size)return null;const b=await blob.arrayBuffer();return hex(await crypto.subtle.digest('SHA-256',b))===a.sha256?b:null;}
export async function readVerified(a){const entry=await get(a.sha256);if(!entry)return null;const b=await verified(entry.blob,a);if(!b)await drop(a.sha256);return b;}
export async function cacheAsset(a,{download=true,signal,onProgress=()=>{}}={}){
 if(inFlight.has(a.sha256))return inFlight.get(a.sha256);
 const work=async()=>{
  if(await readVerified(a)){onProgress(a.size,a.size);return true;}
  if(!download)return false;
  const url=new URL(a.url,import.meta.url);
  // Try the previous app cache first, but accept only verified bytes.
  let blob;try{const old=await caches.match(url.href);if(old){const candidate=await old.blob();if(await verified(candidate,a))blob=candidate;}}catch(_){}
  if(!blob){
   url.searchParams.set('__creole_idb','1');
   const r=await fetch(url.href,{cache:'no-store',signal,priority:'low'});if(r.status!==200)throw Error('HTTP '+r.status);
   if(r.body?.getReader){
    const reader=r.body.getReader(), chunks=[];let n=0,last=0;
    try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>a.size)throw Error('oversize');chunks.push(value);if(performance.now()-last>500||n===a.size){onProgress(n,a.size);last=performance.now();}}}finally{try{await reader.cancel();}catch(_){}}
    blob=new Blob(chunks);
   }else blob=await r.blob();
   if(!await verified(blob,a))throw Error('integrity');
  }
  if(signal?.aborted)throw new DOMException('cancelled','AbortError');
  await put(a.sha256,{blob,sha256:a.sha256});onProgress(a.size,a.size);return true;
 };
 const p=(navigator.locks?.request?navigator.locks.request(DB+':'+a.sha256,{mode:'exclusive',signal},work):work()).finally(()=>inFlight.delete(a.sha256));
 inFlight.set(a.sha256,p);return p;
}
