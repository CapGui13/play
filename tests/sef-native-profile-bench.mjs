import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../creole/v1/',import.meta.url));
const ortDir=process.env.CREOLE_ORT_DIR||path.join(root,'node_modules/onnxruntime-web/dist');
const modelPath=process.env.CREOLE_MODEL||path.join(root,'creole-bids-half-storage.onnx');
const ort=await import(pathToFileURL(path.join(ortDir,'ort.wasm.min.mjs')).href);
import {encode,legalCalls} from '../creole/v1/feature-encoder.mjs';
const source=fs.readFileSync(path.join(root,'feature-encoder.mjs'),'utf8'),systems=JSON.parse(source.match(/const systems=(\[[^\n]*\]);/)[1]);
ort.env.wasm.numThreads=1;
const wasm=fs.readFileSync(path.join(ortDir,'ort-wasm-simd-threaded.wasm')),model=fs.readFileSync(modelPath);
const hash=b=>createHash('sha256').update(b).digest('hex');
if(hash(wasm)!=='4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d'||hash(model)!=='e0ce3c26176e4002ecca261c8ea6747a6be81dcc0dc87c8a4a745218624b1b94')throw Error('Unexpected runtime/model hash');
ort.env.wasm.wasmBinary=wasm;
const session=await ort.InferenceSession.create(model,{executionProviders:['wasm']});
const rows=[];
function add(id,bids,hand,expect,family,competitive=false){
 const history=competitive?bids:bids.flatMap(c=>[c,'PASS']);
 rows.push({id,history,hand,expect,family});
}
const rk=[
 ['B01','KQJ83.QJ7.KQ7.83','5D'],['B02','QJ983.KQ7.KQ7.J3','5C'],
 ['B03','AKJ83.QJ7.KQ7.83','5H'],['B04','AKQ83.J87.KQ7.83','5S'],
 ['B05','AKJ83.87.KJ7.A83','5C'],['B06','AKJ83.A7.KJ7.A83','5D'],
 ['K01','KQ8.KQ7.Q7.KJ987','5D'],['K02','QJ8.KQ7.Q7.KJ987','5C'],
 ['K03','AK8.QJ7.K7.QJ987','5H'],['K04','AKQ.QJ7.K7.QJ987','5S'],
 ['K05','AK8.AJ7.K7.QJ987','5C'],['K06','AK8.AJ7.K7.AJ987','5D']];
for(const [id,hand,expect] of rk)add(id,id[0]==='B'?['1S','2NT','4NT']:['1S','2C','2D','2S','4NT'],hand,expect,'RKCB');
for(const [id,bids,hand,want,family] of [
 ['ST1',['1NT','2C'],'AK83.KQJ9.A54.87','3C','Stayman'],
 ['ST2',['1NT','2C'],'AJ83.KQJ9.A54.87','2NT','Stayman'],
 ['ST3',['1NT','2C'],'AQ83.KQJ9.A54.87','2NT','Stayman'],
 ['SA01',['1NT','2C'],'AK7.KQJ9.A54.873','2H','Stayman'],
 ['SA02',['1NT','2C'],'AJ83.KQ7.AJ7.842','2S','Stayman'],
 ['SA03',['1NT','2C'],'Q32.AJ8.AKJ7.842','2D','Stayman'],
 ['IN1',['1NT'],'KJ3.QT7.Q972.852','2C','Stayman'],
 ['IN2',['1NT'],'KJ3.QJ7.Q972.852','2C','Stayman'],
 ['IN3',['1NT','2C','2H'],'KJ3.QJ7.Q972.852','2NT','Stayman'],
 ['IN4',['1NT','2C','2D'],'KJ3.QJ7.Q972.852','2NT','Stayman'],
 ['MI1',['1NT'],'83.72.KJ9872.852','2NT','Mineurs'],
 ['MI2',['1NT'],'83.72.852.KJ9872','2S','Mineurs'],
 ['M1-2NT',['1NT','2NT'],'KQ3.AJ2.AJ87.852','3C','Mineurs'],
 ['M2-2NT',['1NT','2NT'],'KQ3.AJ2.852.AJ87','3D','Mineurs'],
 ['M6',['1NT'],'83.7.KJ987.QJ982','3D','Mineurs'],
 ['N20',['1S','1NT'],'AKJ83.Q72.K84.92','PASS','1SA NF'],
 ['N21',['1S','1NT'],'AQJ83.K72.Q84.92','PASS','1SA NF'],
 ['N13',['1S','1NT'],'AKJ83.K72.84.Q92','PASS','1SA NF'],
 ['R01',['1C','1S','1NT'],'KQJ83.72.AJ73.82','2C','Roudi'],
 ['R02',['1D','1S','1NT'],'KQJ83.72.82.AJ73','2C','Roudi'],
 ['F27',['1H'],'A942.Q652.QT5.42','3H','Soutiens'],
 ['O27',[],'AQ953.QT4.A32.A9','1NT','Ouvertures'],
 ['O28',[],'AQ3.KQJ98.A32.87','1NT','Ouvertures'],
 ['Q01',['1NT','4NT'],'AQ3.KQ7.KT87.J82','PASS','Quantitatif'],
 ['Q02',['1NT','4NT'],'AK3.KQ7.KJ87.J82','6NT','Quantitatif'],
 ['SA05',['1NT','2D'],'A83.KJ2.AQ87.K65','2H','TexasM'],
 ['SA06',['1NT','2H'],'AJ8.KQ7.KJ87.Q65','2S','TexasM']
])add(id,bids,hand,want,family);
for(const [id,hand,want] of [['D11','AJ83.KQ984.83.92','2C'],['D12','AQJ83.KQ984.8.92','2C'],['D13','AJ5.KJT853.J.875','2D'],['D14','KQJT83.A72.83.92','2D'],['D15','83.KQJ84.8.AJ972','2H'],['D16','KQJ83.82.AJ972.8','2S']])add(id,['1NT'],hand,want,'Multi-Landy',true);
for(const r of rows){if(r.hand.replaceAll('.','').length!==13)throw Error(r.id);}
const calls=i=>i===35?'PASS':i===36?'X':i===37?'XX':`${1+Math.floor(i/5)}${['C','D','H','S','NT'][i%5]}`;
const outputs=[];
for(const system of systems){
 let exact=0;const by={},decisions=[];
 for(const r of rows){
  const q={...r,dealer:'N',vul:'None',system,theirSystem:system};
  const f=encode(q),mask=legalCalls(q.history);
  const v=await session.run({x:new ort.Tensor('float32',f.x,[f.T,1272]),events:new ort.Tensor('int64',f.events,[f.T]),rel:new ort.Tensor('int64',f.rel,[f.T]),systems:new ort.Tensor('int64',f.systems,[2])});
  let pick=-1,best=-Infinity;for(let i=0;i<38;i++)if(mask[i]&&Number.isFinite(v.logits.data[i])&&v.logits.data[i]>best){best=v.logits.data[i];pick=i;}
  if(pick===-1)throw Error('illegal/empty '+system+' '+r.id);
  const actual=calls(pick),ok=actual===r.expect;exact+=Number(ok);const b=by[r.family]??={n:0,exact:0};b.n++;b.exact+=Number(ok);decisions.push({id:r.id,actual,expected:r.expect});
 }
 outputs.push({system,exact,total:rows.length,by,decisions});console.log(system,exact+'/'+rows.length);
}
outputs.sort((a,b)=>b.exact-a.exact);fs.writeFileSync(process.argv[2]||'native-profile-bench.json',JSON.stringify({rows,outputs},null,2));await session.release();
